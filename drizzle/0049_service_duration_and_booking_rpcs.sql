-- Custom SQL migration file, put your code below! --

-- Realistic durations per service, from the seed catalog's own description
-- text ("45 min online analýza", "30 min online...", "60 minut společně v
-- gymu", "Masáž 30/60 minut"). Left NULL for the "cyclic" deliverables
-- (nutrition/training plans) — those aren't a single time-boxed session.
UPDATE public.service_types SET duration_minutes = 45 WHERE slug = 'vstupni-konzultace';
UPDATE public.service_types SET duration_minutes = 30 WHERE slug = 'kontrolni-konzultace';
UPDATE public.service_types SET duration_minutes = 30 WHERE slug = 'analyza-doplnku-stravy';
UPDATE public.service_types SET duration_minutes = 60 WHERE slug = 'osobni-trenink';
UPDATE public.service_types SET duration_minutes = 20 WHERE slug = 'inbody-mereni';
UPDATE public.service_types SET duration_minutes = 30 WHERE slug = 'masaz-30';
UPDATE public.service_types SET duration_minutes = 60 WHERE slug = 'masaz-60';

-- get_public_available_slots and create_public_booking now take a specific
-- service_type_id instead of a bare p_slot_minutes/p_category — a 30-minute
-- massage and a 60-minute massage are the same category but need different
-- slot grids, which only the specific service can tell us. Both dropped and
-- recreated (not CREATE OR REPLACE) since the parameter list itself changes.
DROP FUNCTION IF EXISTS public.get_public_available_slots(int, int, service_category);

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

  -- Unknown service, or a "cyclic" deliverable with no duration configured
  -- (nothing to book as a calendar slot) — nothing to offer either way.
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
    )
  ORDER BY cs.starts_at;
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_available_slots(uuid, int) FROM public;
GRANT EXECUTE ON FUNCTION public.get_public_available_slots(uuid, int) TO anon, authenticated;

-- create_public_booking: p_ends_at/p_category replaced by p_service_type_id
-- — the end time is now derived from that service's duration server-side
-- (never trusted from the caller), and the resulting event carries a real
-- service_type_id/assignment_id instead of just a category label in notes,
-- same pattern as create_client_booking_for_service below.
DROP FUNCTION IF EXISTS public.create_public_booking(text, text, text, text, timestamptz, timestamptz, service_category);

CREATE OR REPLACE FUNCTION public.create_public_booking(
  p_name text,
  p_email text,
  p_phone text,
  p_message text,
  p_starts_at timestamptz,
  p_service_type_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_provider_id uuid;
  v_client_id uuid;
  v_event_id uuid;
  v_assignment_id uuid;
  v_duration_minutes int;
  v_category public.service_category;
  v_price_cents integer;
  v_category_label text;
  v_ends_at timestamptz;
  v_start_date date;
BEGIN
  SELECT id INTO v_provider_id FROM public.providers ORDER BY created_at LIMIT 1;
  IF v_provider_id IS NULL THEN
    RAISE EXCEPTION 'no provider configured';
  END IF;

  IF p_name IS NULL OR btrim(p_name) = '' OR p_email IS NULL OR btrim(p_email) = '' THEN
    RAISE EXCEPTION 'name and email are required';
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
  ) THEN
    RAISE EXCEPTION 'slot no longer available';
  END IF;

  SELECT id INTO v_client_id FROM public.clients WHERE email = p_email;
  IF v_client_id IS NULL THEN
    -- provider_id is NOT NULL on clients — this insert was missing it
    -- entirely before (pre-existing bug, not introduced by this migration),
    -- which meant a genuinely new visitor's booking could never actually
    -- complete. Fixed here since this function is being touched anyway.
    INSERT INTO public.clients (provider_id, name, email, phone)
    VALUES (v_provider_id, btrim(p_name), btrim(p_email), nullif(btrim(p_phone), ''))
    RETURNING id INTO v_client_id;
  END IF;

  -- Reuse or create an assignment for (client, service), same as
  -- create_client_booking_for_service — so the event carries a real
  -- service_type_id/assignment_id and shows up properly on the admin side
  -- (service name, price) instead of only a category label in notes.
  SELECT id INTO v_assignment_id
  FROM public.client_service_assignments
  WHERE client_id = v_client_id
    AND service_type_id = p_service_type_id
    AND status = 'active'
  LIMIT 1;

  IF v_assignment_id IS NULL THEN
    INSERT INTO public.client_service_assignments (
      client_id, service_type_id, provider_id, price_cents, status
    )
    VALUES (v_client_id, p_service_type_id, v_provider_id, v_price_cents, 'active')
    RETURNING id INTO v_assignment_id;
  END IF;

  v_category_label := CASE v_category
    WHEN 'trenink' THEN 'Trénink'
    WHEN 'vyziva' THEN 'Konzultace'
    WHEN 'regenerace' THEN 'Masáž'
    ELSE 'Rezervace'
  END;

  INSERT INTO public.calendar_events (
    provider_id, client_id, service_type_id, assignment_id, starts_at, ends_at, status, notes
  )
  VALUES (
    v_provider_id,
    v_client_id,
    p_service_type_id,
    v_assignment_id,
    p_starts_at,
    v_ends_at,
    'booked',
    trim(both E'\n' from concat_ws(E'\n',
      v_category_label || ' (rezervace z webu)',
      nullif(btrim(p_phone), ''),
      nullif(btrim(p_message), '')
    ))
  )
  RETURNING id INTO v_event_id;

  RETURN v_event_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_public_booking(text, text, text, text, timestamptz, uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.create_public_booking(text, text, text, text, timestamptz, uuid) TO anon, authenticated;

-- create_client_booking_for_service: same duration fix (p_ends_at dropped,
-- derived from service_types.duration_minutes server-side) plus catching up
-- its availability_windows check to the recurrence model from the 0045
-- migration (start_date/recurrence_unit/interval_weeks) — it was still on
-- the old plain-weekday check, a pre-existing inconsistency this folds in
-- while touching this function anyway.
DROP FUNCTION IF EXISTS public.create_client_booking_for_service(uuid, timestamptz, timestamptz, text);

CREATE OR REPLACE FUNCTION public.create_client_booking_for_service(
  p_service_type_id uuid,
  p_starts_at timestamptz,
  p_message text DEFAULT NULL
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
  v_price_cents integer;
  v_duration_minutes int;
  v_category public.service_category;
  v_ends_at timestamptz;
  v_start_date date;
  v_event_id uuid;
BEGIN
  v_client_id := public.current_client_id();
  IF v_client_id IS NULL THEN
    RAISE EXCEPTION 'not a client';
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

  SELECT id INTO v_assignment_id
  FROM public.client_service_assignments
  WHERE client_id = v_client_id
    AND service_type_id = p_service_type_id
    AND status = 'active'
  LIMIT 1;

  IF v_assignment_id IS NULL THEN
    INSERT INTO public.client_service_assignments (
      client_id, service_type_id, provider_id, price_cents, status
    )
    VALUES (v_client_id, p_service_type_id, v_provider_id, v_price_cents, 'active')
    RETURNING id INTO v_assignment_id;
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
  ) THEN
    RAISE EXCEPTION 'slot no longer available';
  END IF;

  INSERT INTO public.calendar_events (
    provider_id, client_id, service_type_id, assignment_id, starts_at, ends_at, status, notes
  )
  VALUES (
    v_provider_id, v_client_id, p_service_type_id, v_assignment_id, p_starts_at, v_ends_at, 'booked',
    nullif(btrim(p_message), '')
  )
  RETURNING id INTO v_event_id;

  RETURN v_event_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_client_booking_for_service(uuid, timestamptz, text) FROM public;
GRANT EXECUTE ON FUNCTION public.create_client_booking_for_service(uuid, timestamptz, text) TO authenticated;
