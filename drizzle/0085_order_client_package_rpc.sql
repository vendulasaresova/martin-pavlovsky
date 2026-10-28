-- order_client_package: self-service equivalent of createAssignment
-- (admin/clients/actions.ts) for a signed-in client — lets them request a
-- package (a units count from PACKAGE_CATALOG, lib/packages.ts) or a
-- cyclic plan (nutriční/tréninkový plán, duration_minutes IS NULL)
-- themselves, instead of waiting for the provider to add it in the admin.
--
-- SECURITY DEFINER because client_service_assignments has no client-insert
-- RLS policy — unlike the events_update_client pattern (an UPDATE scoped to
-- a row the client already owns), an INSERT policy broad enough to let a
-- client create a row at all would also let them set price_cents/paid_at to
-- anything themselves. So this function (not a widened RLS policy) is what
-- keeps those honest: it never reads price or validity from its caller,
-- only from service_types and the package table below, and paid_at is
-- never set here at all — same "confirmBookingPayment does that, not this"
-- split the booking flow already uses. Mirrors
-- create_client_booking_for_service's "find a reusable active assignment,
-- else create one" shape.
--
-- Package prices/validity duplicate PACKAGE_CATALOG in lib/packages.ts —
-- keep both in sync when the price list (/cenik) changes, same as that
-- file's own comment already asks for createAssignment.
CREATE OR REPLACE FUNCTION public.order_client_package(
  p_service_type_id uuid,
  p_units int DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_client_id uuid;
  v_provider_id uuid;
  v_slug text;
  v_duration_minutes int;
  v_catalog_price_cents int;
  v_price_cents int;
  v_valid_months int;
  v_valid_until date;
  v_assignment_id uuid;
BEGIN
  v_client_id := public.current_client_id();
  IF v_client_id IS NULL THEN
    RAISE EXCEPTION 'not a client';
  END IF;

  SELECT provider_id INTO v_provider_id FROM public.clients WHERE id = v_client_id;
  IF v_provider_id IS NULL THEN
    RAISE EXCEPTION 'client not found';
  END IF;

  SELECT slug, duration_minutes, price_cents
  INTO v_slug, v_duration_minutes, v_catalog_price_cents
  FROM public.service_types
  WHERE id = p_service_type_id;

  IF v_slug IS NULL THEN
    RAISE EXCEPTION 'service not found';
  END IF;

  IF p_units IS NOT NULL THEN
    -- Balíček — cena a platnost z PACKAGE_CATALOG (lib/packages.ts).
    v_price_cents := CASE
      WHEN v_slug = 'osobni-trenink' AND p_units = 5 THEN 332500
      WHEN v_slug = 'osobni-trenink' AND p_units = 10 THEN 630000
      WHEN v_slug = 'kontrolni-konzultace' AND p_units = 3 THEN 140000
      WHEN v_slug = 'kontrolni-konzultace' AND p_units = 5 THEN 225000
      WHEN v_slug = 'kontrolni-konzultace' AND p_units = 10 THEN 425000
      ELSE NULL
    END;
    v_valid_months := CASE
      WHEN v_slug = 'osobni-trenink' AND p_units = 5 THEN 2
      WHEN v_slug = 'osobni-trenink' AND p_units = 10 THEN 4
      WHEN v_slug = 'kontrolni-konzultace' AND p_units = 3 THEN 3
      WHEN v_slug = 'kontrolni-konzultace' AND p_units = 5 THEN 6
      WHEN v_slug = 'kontrolni-konzultace' AND p_units = 10 THEN 12
      ELSE NULL
    END;
    IF v_price_cents IS NULL THEN
      RAISE EXCEPTION 'package not offered';
    END IF;
    v_valid_until := (CURRENT_DATE + (v_valid_months || ' months')::interval)::date;
  ELSE
    -- Cyklická služba (výživový/tréninkový plán) — duration_minutes IS NULL
    -- je přesně to, co ji dělá "neobjednatelnou jako termín" (viz
    -- getBookableServices). Jednotková katalogová cena, bez platnosti.
    IF v_duration_minutes IS NOT NULL THEN
      RAISE EXCEPTION 'not a plan service';
    END IF;
    v_price_cents := v_catalog_price_cents;
    v_valid_until := NULL;
  END IF;

  -- Reuse an existing unpaid request for the exact same thing rather than
  -- piling up a new one every time the client re-opens the sheet.
  SELECT id INTO v_assignment_id
  FROM public.client_service_assignments
  WHERE client_id = v_client_id
    AND service_type_id = p_service_type_id
    AND status = 'active'
    AND paid_at IS NULL
    AND units IS NOT DISTINCT FROM p_units
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_assignment_id IS NULL THEN
    INSERT INTO public.client_service_assignments (
      client_id, service_type_id, provider_id, units, price_cents, valid_until, status
    )
    VALUES (
      v_client_id, p_service_type_id, v_provider_id, p_units, v_price_cents, v_valid_until, 'active'
    )
    RETURNING id INTO v_assignment_id;
  END IF;

  RETURN v_assignment_id;
END;
$$;

REVOKE ALL ON FUNCTION public.order_client_package(uuid, int) FROM public;
GRANT EXECUTE ON FUNCTION public.order_client_package(uuid, int) TO authenticated;
