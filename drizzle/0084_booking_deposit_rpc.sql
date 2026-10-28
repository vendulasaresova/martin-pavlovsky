-- Same body as 0076's create_client_booking_for_service, plus:
--  - p_payment_choice ('full' | 'deposit') picks what the client has to
--    pay via QR to confirm (payment-qr.ts) — the whole price, or just the
--    200 Kč deposit with the rest owed in cash at the session.
--  - no new payment required at all when the assignment picked above is
--    already paid for (a prepaid balíček, or any already-settled service) —
--    this booking rides on that, same as before this feature existed.
--  - the "slot no longer available" conflict check now ignores a booking
--    that still needs its deposit and was made more than 24h ago: an
--    unpaid hold releases the slot instead of blocking it forever. No new
--    scheduled job for this — every future availability check already
--    re-evaluates this condition live, so the slot is correctly free again
--    the moment the 24h window passes, nothing has to actively "clean up"
--    the stale row for that to be true.
DROP FUNCTION IF EXISTS public.create_client_booking_for_service(uuid, timestamptz, text);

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
      client_id, service_type_id, provider_id, price_cents, status
    )
    VALUES (v_client_id, p_service_type_id, v_provider_id, v_price_cents, 'active')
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

-- get_public_available_slots (0049) needs the exact same "an unconfirmed
-- hold past 24h doesn't block the slot" exclusion as the booking RPC above
-- — otherwise a slot the booking RPC would actually accept still wouldn't
-- show up as offered in the first place. Same signature, so a plain
-- CREATE OR REPLACE (no DROP needed this time).
CREATE OR REPLACE FUNCTION public.get_public_available_slots(
  p_service_type_id uuid,
  p_days int DEFAULT 21
)
RETURNS TABLE(starts_at timestamptz, ends_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
DECLARE
  v_provider_id uuid;
  v_slot_minutes int;
  v_category public.service_category;
BEGIN
  SELECT id INTO v_provider_id FROM public.providers ORDER BY created_at LIMIT 1;
  IF v_provider_id IS NULL THEN
    RETURN;
  END IF;

  SELECT duration_minutes, category INTO v_slot_minutes, v_category
  FROM public.service_types
  WHERE id = p_service_type_id;

  IF v_slot_minutes IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  WITH days AS (
    SELECT generate_series(
      date_trunc('day', now() AT TIME ZONE 'Europe/Prague'),
      date_trunc('day', now() AT TIME ZONE 'Europe/Prague') + (p_days || ' days')::interval,
      interval '1 day'
    )::date AS day
  ),
  windows AS (
    SELECT d.day, aw.start_time, aw.end_time
    FROM days d
    JOIN public.availability_windows aw
      ON aw.provider_id = v_provider_id
     AND d.day >= aw.start_date
     AND (aw.end_date IS NULL OR d.day <= aw.end_date)
     AND (
       aw.recurrence_unit = 'day'
       OR (d.day - aw.start_date) % (7 * aw.interval_weeks) = 0
     )
     AND v_category = ANY(aw.categories)
  ),
  candidate_slots AS (
    SELECT
      ((w.day + w.start_time) AT TIME ZONE 'Europe/Prague')
        + (s.n || ' minutes')::interval AS starts_at
    FROM windows w,
      LATERAL generate_series(
        0,
        (EXTRACT(EPOCH FROM (w.end_time - w.start_time)) / 60)::int - v_slot_minutes,
        v_slot_minutes
      ) AS s(n)
  )
  SELECT
    cs.starts_at,
    cs.starts_at + (v_slot_minutes || ' minutes')::interval AS ends_at
  FROM candidate_slots cs
  WHERE cs.starts_at > now()
    AND NOT EXISTS (
      SELECT 1 FROM public.calendar_events ce
      WHERE ce.provider_id = v_provider_id
        AND ce.status <> 'cancelled'
        AND ce.starts_at < cs.starts_at + (v_slot_minutes || ' minutes')::interval
        AND ce.ends_at > cs.starts_at
        AND NOT (
          ce.deposit_amount_cents IS NOT NULL
          AND ce.paid_at IS NULL
          AND ce.created_at < now() - interval '24 hours'
        )
    )
  ORDER BY cs.starts_at;
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_available_slots(uuid, int) FROM public;
GRANT EXECUTE ON FUNCTION public.get_public_available_slots(uuid, int) TO anon, authenticated;
