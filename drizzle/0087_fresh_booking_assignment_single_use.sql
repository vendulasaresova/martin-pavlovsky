-- Same body as 0084's create_client_booking_for_service, with one change:
-- a brand-new assignment this function auto-creates for a first-time
-- single-session booking (no existing assignment matched) now gets
-- units = 1, not NULL.
--
-- Bug this fixes: units IS NULL means "no cap" — intentional for an
-- admin-created ongoing/retainer assignment (createAssignment leaves units
-- blank on purpose for those), but wrong for a one-off self-service
-- booking. Once confirmBookingPayment (admin/clients/actions.ts) marks that
-- fresh assignment paid — which it does, to keep one payments ledger — the
-- very next booking of the same service found this same assignment, saw it
-- was paid, and skipped asking for a deposit too. units = 1 makes the
-- assignment "full" after that first booking (the units > count(events)
-- check a few lines down already existed for this exact purpose), so the
-- next booking of the service correctly creates — and pays for — a new
-- assignment of its own instead of riding the first one forever. A real
-- package (p_units set via order_client_package, 0085) is unaffected: this
-- branch only runs when nothing existing matched at all.
CREATE OR REPLACE FUNCTION public.create_client_booking_for_service(
  p_service_type_id uuid,
  p_starts_at timestamptz,
  p_message text DEFAULT NULL,
  p_payment_choice text DEFAULT 'full'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_client_id uuid;
  v_provider_id uuid;
  v_assignment_id uuid;
  v_assignment_paid_at timestamptz;
  v_price_cents integer;
  v_duration_minutes int;
  v_category public.service_category;
  v_ends_at timestamptz;
  v_start_date date;
  v_event_id uuid;
  v_deposit_cents integer;
  v_cash_remainder_cents integer;
BEGIN
  v_client_id := public.current_client_id();
  IF v_client_id IS NULL THEN
    RAISE EXCEPTION 'not a client';
  END IF;

  IF p_payment_choice NOT IN ('full', 'deposit') THEN
    RAISE EXCEPTION 'invalid payment choice';
  END IF;

  SELECT provider_id INTO v_provider_id
  FROM public.clients
  WHERE id = v_client_id;

  IF v_provider_id IS NULL THEN
    RAISE EXCEPTION 'client not found';
  END IF;

  SELECT duration_minutes, category, price_cents
  INTO v_duration_minutes, v_category, v_price_cents
  FROM public.service_types
  WHERE id = p_service_type_id;

  IF v_duration_minutes IS NULL THEN
    RAISE EXCEPTION 'service not bookable';
  END IF;

  IF p_starts_at <= now() THEN
    RAISE EXCEPTION 'invalid time range';
  END IF;

  v_ends_at := p_starts_at + (v_duration_minutes || ' minutes')::interval;
  v_start_date := (p_starts_at AT TIME ZONE 'Europe/Prague')::date;

  -- Balíček (units set) s volnou konzultací má přednost před záznamem bez
  -- omezení (units NULL). Mezi balíčky vyhrává nejstarší. Zrušené události se
  -- do obsazení nepočítají.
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
      client_id, service_type_id, provider_id, price_cents, units, status
    )
    VALUES (v_client_id, p_service_type_id, v_provider_id, v_price_cents, 1, 'active')
    RETURNING id INTO v_assignment_id;
    v_assignment_paid_at := NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.availability_windows
    WHERE provider_id = v_provider_id
      AND v_start_date >= start_date
      AND (end_date IS NULL OR v_start_date <= end_date)
      AND (
        recurrence_unit = 'day'
        OR (v_start_date - start_date) % (7 * interval_weeks) = 0
      )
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
      -- An unconfirmed hold past its 24h window doesn't block a new
      -- booking — see this migration's header comment.
      AND NOT (
        deposit_amount_cents IS NOT NULL
        AND paid_at IS NULL
        AND created_at < now() - interval '24 hours'
      )
  ) THEN
    RAISE EXCEPTION 'slot no longer available';
  END IF;

  -- Already-paid assignment (a settled balíček, or any other already-
  -- confirmed service) covers this booking outright — no fresh deposit.
  IF v_assignment_paid_at IS NOT NULL THEN
    v_deposit_cents := NULL;
    v_cash_remainder_cents := NULL;
  ELSIF p_payment_choice = 'deposit' THEN
    v_deposit_cents := 20000;
    v_cash_remainder_cents := greatest(v_price_cents - 20000, 0);
  ELSE
    v_deposit_cents := v_price_cents;
    v_cash_remainder_cents := NULL;
  END IF;

  INSERT INTO public.calendar_events (
    provider_id, client_id, service_type_id, assignment_id, starts_at, ends_at, status, notes,
    deposit_amount_cents, cash_remainder_cents
  )
  VALUES (
    v_provider_id, v_client_id, p_service_type_id, v_assignment_id, p_starts_at, v_ends_at, 'booked',
    nullif(btrim(p_message), ''),
    v_deposit_cents, v_cash_remainder_cents
  )
  RETURNING id INTO v_event_id;

  RETURN v_event_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_client_booking_for_service(uuid, timestamptz, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.create_client_booking_for_service(uuid, timestamptz, text, text) TO authenticated;
