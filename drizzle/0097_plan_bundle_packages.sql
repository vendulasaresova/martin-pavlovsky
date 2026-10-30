-- "Balíček Výživa" becomes a real, admin-editable service_packages row
-- instead of a price hardcoded in code (Martin, 2026-10) — same place and
-- same calculator as the Konzultace/Osobní trénink balíčky, just with a
-- second price (the bundled plán) folded in. bundled_plan_service_type_id
-- is what marks a package row as this kind: units of Konzultace (the
-- existing service_type_id/units columns, unchanged meaning) bundled
-- together with one purchase of that plan for a single combined price.
ALTER TABLE "service_packages"
  ADD COLUMN "bundled_plan_service_type_id" uuid REFERENCES "service_types"("id") ON DELETE SET NULL;
--> statement-breakpoint

ALTER TABLE "service_packages" DROP CONSTRAINT "service_packages_service_type_id_units_unique";
--> statement-breakpoint

ALTER TABLE "service_packages" ADD CONSTRAINT "service_packages_service_type_id_units_unique"
  UNIQUE("service_type_id", "units", "bundled_plan_service_type_id");
--> statement-breakpoint

-- The two bundle variants, migrated from their old hardcoded prices
-- (services-content.ts/cenik/public-order-map.ts, now read live instead).
INSERT INTO "service_packages" (
  "service_type_id", "units", "price_cents", "valid_months", "bundled_plan_service_type_id"
)
SELECT
  konzultace.id, 6, 523000, 6, plan.id
FROM "service_types" konzultace, "service_types" plan
WHERE konzultace.slug = 'kontrolni-konzultace' AND plan.slug = 'nutricni-plan';
--> statement-breakpoint

INSERT INTO "service_packages" (
  "service_type_id", "units", "price_cents", "valid_months", "bundled_plan_service_type_id"
)
SELECT
  konzultace.id, 6, 573000, 6, plan.id
FROM "service_types" konzultace, "service_types" plan
WHERE konzultace.slug = 'kontrolni-konzultace' AND plan.slug = 'nutricni-plan-s-omezenim';
--> statement-breakpoint

-- create_public_order, updated: Branch D (bundle) now prices itself from
-- the service_packages rows above instead of a hardcoded CASE — same
-- change order_client_package went through in the 0089 migration, for the
-- same reason (an admin-edited price should actually take effect).
CREATE OR REPLACE FUNCTION public.create_public_order(
  p_name text,
  p_email text,
  p_phone text,
  p_service_type_id uuid,
  p_units int DEFAULT NULL,
  p_bundle boolean DEFAULT false,
  p_starts_at timestamptz DEFAULT NULL
)
RETURNS TABLE(
  out_assignment_id uuid,
  out_linked_assignment_id uuid,
  out_event_id uuid,
  out_total_price_cents int,
  out_currency text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_provider_id uuid;
  v_client_id uuid;
  v_slug text;
  v_name text;
  v_category public.service_category;
  v_duration_minutes int;
  v_price_cents int;
  v_currency text := 'CZK';
  v_konzultace_id uuid;
  v_konzultace_duration int;
  v_konzultace_price int;
  v_assignment_id uuid;
  v_assignment_paid_at timestamptz;
  v_linked_assignment_id uuid;
  v_event_id uuid;
  v_ends_at timestamptz;
  v_start_date date;
  v_plan_price_cents int;
  v_bundle_units int;
  v_bundle_valid_months int;
  v_total_cents int;
BEGIN
  SELECT id INTO v_provider_id FROM public.providers ORDER BY created_at LIMIT 1;
  IF v_provider_id IS NULL THEN
    RAISE EXCEPTION 'no provider configured';
  END IF;

  IF p_name IS NULL OR btrim(p_name) = '' OR p_email IS NULL OR btrim(p_email) = '' THEN
    RAISE EXCEPTION 'name and email are required';
  END IF;

  SELECT slug, name, category, duration_minutes, price_cents
  INTO v_slug, v_name, v_category, v_duration_minutes, v_price_cents
  FROM public.service_types
  WHERE id = p_service_type_id;

  IF v_slug IS NULL THEN
    RAISE EXCEPTION 'service not found';
  END IF;

  IF p_bundle AND v_slug NOT IN ('nutricni-plan', 'nutricni-plan-s-omezenim') THEN
    RAISE EXCEPTION 'bundle not available for this service';
  END IF;

  -- Find-or-create the client by e-mail — same as create_public_booking.
  SELECT id INTO v_client_id FROM public.clients WHERE email = btrim(p_email);
  IF v_client_id IS NULL THEN
    INSERT INTO public.clients (provider_id, name, email, phone)
    VALUES (v_provider_id, btrim(p_name), btrim(p_email), nullif(btrim(p_phone), ''))
    RETURNING id INTO v_client_id;
  END IF;

  ----------------------------------------------------------------------
  -- Branch C/D: cyclic plan — needs its companion Konzultace slot too.
  ----------------------------------------------------------------------
  IF v_duration_minutes IS NULL THEN
    IF p_starts_at IS NULL THEN
      RAISE EXCEPTION 'a plan needs a konzultace slot';
    END IF;

    SELECT id, duration_minutes, price_cents INTO v_konzultace_id, v_konzultace_duration, v_konzultace_price
    FROM public.service_types WHERE slug = 'kontrolni-konzultace';
    IF v_konzultace_id IS NULL THEN
      RAISE EXCEPTION 'konzultace service missing';
    END IF;

    v_ends_at := p_starts_at + (v_konzultace_duration || ' minutes')::interval;
    v_start_date := (p_starts_at AT TIME ZONE 'Europe/Prague')::date;

    IF p_starts_at <= now() THEN
      RAISE EXCEPTION 'invalid time range';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM public.availability_windows
      WHERE provider_id = v_provider_id
        AND v_start_date >= start_date
        AND (end_date IS NULL OR v_start_date <= end_date)
        AND (recurrence_unit = 'day' OR (v_start_date - start_date) % (7 * interval_weeks) = 0)
        AND start_time <= (p_starts_at AT TIME ZONE 'Europe/Prague')::time
        AND end_time >= (v_ends_at AT TIME ZONE 'Europe/Prague')::time
        AND 'vyziva'::public.service_category = ANY(categories)
    ) THEN
      RAISE EXCEPTION 'slot outside availability';
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.calendar_events
      WHERE provider_id = v_provider_id
        AND status <> 'cancelled'
        AND starts_at < v_ends_at
        AND ends_at > p_starts_at
        AND NOT (
          deposit_amount_cents IS NOT NULL AND paid_at IS NULL
          AND created_at < now() - interval '24 hours'
        )
    ) THEN
      RAISE EXCEPTION 'slot no longer available';
    END IF;

    IF p_bundle THEN
      SELECT sp.price_cents, sp.units, sp.valid_months
      INTO v_plan_price_cents, v_bundle_units, v_bundle_valid_months
      FROM public.service_packages sp
      WHERE sp.service_type_id = v_konzultace_id AND sp.bundled_plan_service_type_id = p_service_type_id;

      IF v_plan_price_cents IS NULL THEN
        RAISE EXCEPTION 'bundle not offered';
      END IF;
    ELSE
      v_plan_price_cents := v_price_cents;
      v_bundle_units := 1;
      v_bundle_valid_months := NULL;
    END IF;

    INSERT INTO public.client_service_assignments (
      client_id, service_type_id, provider_id, price_cents, status
    )
    VALUES (v_client_id, p_service_type_id, v_provider_id, v_plan_price_cents, 'active')
    RETURNING id INTO v_assignment_id;

    -- Konzultace assignment: 1 unit normally, the package's own unit count
    -- for the bundle (the rest are already paid for as part of the plan's
    -- price above, so this one gets no price of its own — getPendingAssignmentOrders
    -- and friends only flag a row with a non-null price_cents).
    INSERT INTO public.client_service_assignments (
      client_id, service_type_id, provider_id, units, valid_until, status, linked_order_id
    )
    VALUES (
      v_client_id, v_konzultace_id, v_provider_id,
      v_bundle_units,
      CASE WHEN p_bundle THEN (CURRENT_DATE + (v_bundle_valid_months || ' months')::interval)::date ELSE NULL END,
      'active', v_assignment_id
    )
    RETURNING id INTO v_linked_assignment_id;

    INSERT INTO public.calendar_events (
      provider_id, client_id, service_type_id, assignment_id, starts_at, ends_at, status, notes,
      deposit_amount_cents
    )
    VALUES (
      v_provider_id, v_client_id, v_konzultace_id, v_linked_assignment_id, p_starts_at, v_ends_at,
      'booked', v_name || ' (objednávka z webu)',
      NULL -- the plan assignment above carries the combined price; nothing separate owed on this event
    )
    RETURNING id INTO v_event_id;

    v_total_cents := v_plan_price_cents + (CASE WHEN p_bundle THEN 0 ELSE v_konzultace_price END);

    RETURN QUERY SELECT v_assignment_id, v_linked_assignment_id, v_event_id, v_total_cents, v_currency;
    RETURN;
  END IF;

  ----------------------------------------------------------------------
  -- Branch B: balíček of a repeat service (Konzultace / Osobní trénink).
  ----------------------------------------------------------------------
  IF p_units IS NOT NULL THEN
    SELECT price_cents INTO v_total_cents
    FROM public.service_packages
    WHERE service_type_id = p_service_type_id AND units = p_units
      AND bundled_plan_service_type_id IS NULL;

    IF v_total_cents IS NULL THEN
      RAISE EXCEPTION 'package not offered';
    END IF;

    INSERT INTO public.client_service_assignments (
      client_id, service_type_id, provider_id, units, price_cents,
      valid_until, status
    )
    SELECT v_client_id, p_service_type_id, v_provider_id, p_units, v_total_cents,
      (CURRENT_DATE + (sp.valid_months || ' months')::interval)::date, 'active'
    FROM public.service_packages sp
    WHERE sp.service_type_id = p_service_type_id AND sp.units = p_units
      AND sp.bundled_plan_service_type_id IS NULL
    RETURNING id INTO v_assignment_id;

    RETURN QUERY SELECT v_assignment_id, NULL::uuid, NULL::uuid, v_total_cents, v_currency;
    RETURN;
  END IF;

  ----------------------------------------------------------------------
  -- Branch A: a single directly time-bookable service.
  ----------------------------------------------------------------------
  IF p_starts_at IS NULL THEN
    RAISE EXCEPTION 'this service needs a time slot';
  END IF;

  v_ends_at := p_starts_at + (v_duration_minutes || ' minutes')::interval;
  v_start_date := (p_starts_at AT TIME ZONE 'Europe/Prague')::date;

  IF p_starts_at <= now() THEN
    RAISE EXCEPTION 'invalid time range';
  END IF;

  SELECT a.id, a.paid_at INTO v_assignment_id, v_assignment_paid_at
  FROM public.client_service_assignments a
  WHERE a.client_id = v_client_id
    AND a.service_type_id = p_service_type_id
    AND a.status = 'active'
    AND (a.valid_until IS NULL OR a.valid_until >= v_start_date)
    AND (
      a.units IS NULL
      OR a.units > (
        SELECT count(*) FROM public.calendar_events e
        WHERE e.assignment_id = a.id AND e.status <> 'cancelled'
      )
    )
  ORDER BY (a.units IS NULL), a.created_at
  LIMIT 1;

  IF v_assignment_id IS NULL THEN
    INSERT INTO public.client_service_assignments (
      client_id, service_type_id, provider_id, units, price_cents, status
    )
    VALUES (v_client_id, p_service_type_id, v_provider_id, 1, v_price_cents, 'active')
    RETURNING id INTO v_assignment_id;
    v_assignment_paid_at := NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.availability_windows
    WHERE provider_id = v_provider_id
      AND v_start_date >= start_date
      AND (end_date IS NULL OR v_start_date <= end_date)
      AND (recurrence_unit = 'day' OR (v_start_date - start_date) % (7 * interval_weeks) = 0)
      AND start_time <= (p_starts_at AT TIME ZONE 'Europe/Prague')::time
      AND end_time >= (v_ends_at AT TIME ZONE 'Europe/Prague')::time
      AND v_category = ANY(categories)
  ) THEN
    RAISE EXCEPTION 'slot outside availability';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.calendar_events
    WHERE provider_id = v_provider_id
      AND status <> 'cancelled'
      AND starts_at < v_ends_at
      AND ends_at > p_starts_at
      AND NOT (
        deposit_amount_cents IS NOT NULL AND paid_at IS NULL
        AND created_at < now() - interval '24 hours'
      )
  ) THEN
    RAISE EXCEPTION 'slot no longer available';
  END IF;

  v_total_cents := CASE WHEN v_assignment_paid_at IS NOT NULL THEN NULL ELSE v_price_cents END;

  INSERT INTO public.calendar_events (
    provider_id, client_id, service_type_id, assignment_id, starts_at, ends_at, status, notes,
    deposit_amount_cents
  )
  VALUES (
    v_provider_id, v_client_id, p_service_type_id, v_assignment_id, p_starts_at, v_ends_at, 'booked',
    v_name || ' (objednávka z webu)',
    v_total_cents
  )
  RETURNING id INTO v_event_id;

  RETURN QUERY SELECT v_assignment_id, NULL::uuid, v_event_id, v_total_cents, v_currency;
END;
$$;

REVOKE ALL ON FUNCTION public.create_public_order(text, text, text, uuid, int, boolean, timestamptz) FROM public;
GRANT EXECUTE ON FUNCTION public.create_public_order(text, text, text, uuid, int, boolean, timestamptz) TO anon, authenticated;
