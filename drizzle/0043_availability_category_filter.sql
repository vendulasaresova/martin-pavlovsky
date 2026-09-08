-- Custom SQL migration file, put your code below! --

-- Adds a category filter to the public availability/booking RPCs, following
-- the `categories` column added to availability_windows in 0042 — a block
-- now only contributes slots for the categories it's tagged with, and (when
-- a specific category is requested) create_public_booking re-validates
-- against that same subset instead of any block covering the time.
DROP FUNCTION IF EXISTS public.get_public_available_slots(int, int);

CREATE OR REPLACE FUNCTION public.get_public_available_slots(
  p_slot_minutes int DEFAULT 60,
  p_days int DEFAULT 21,
  p_category service_category DEFAULT NULL
)
RETURNS TABLE(starts_at timestamptz, ends_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
DECLARE
  v_provider_id uuid;
BEGIN
  SELECT id INTO v_provider_id FROM public.providers ORDER BY created_at LIMIT 1;
  IF v_provider_id IS NULL THEN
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
     AND aw.weekday = extract(dow from d.day)::int
     AND (p_category IS NULL OR p_category = ANY(aw.categories))
  ),
  candidate_slots AS (
    SELECT
      ((w.day + w.start_time) AT TIME ZONE 'Europe/Prague')
        + (s.n || ' minutes')::interval AS starts_at
    FROM windows w,
      LATERAL generate_series(
        0,
        (EXTRACT(EPOCH FROM (w.end_time - w.start_time)) / 60)::int - p_slot_minutes,
        p_slot_minutes
      ) AS s(n)
  )
  SELECT
    cs.starts_at,
    cs.starts_at + (p_slot_minutes || ' minutes')::interval AS ends_at
  FROM candidate_slots cs
  WHERE cs.starts_at > now()
    AND NOT EXISTS (
      SELECT 1 FROM public.calendar_events ce
      WHERE ce.provider_id = v_provider_id
        AND ce.status <> 'cancelled'
        AND ce.starts_at < cs.starts_at + (p_slot_minutes || ' minutes')::interval
        AND ce.ends_at > cs.starts_at
    )
  ORDER BY cs.starts_at;
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_available_slots(int, int, service_category) FROM public;
GRANT EXECUTE ON FUNCTION public.get_public_available_slots(int, int, service_category) TO anon, authenticated;

-- create_public_booking gains the same p_category param, both to re-validate
-- against the right subset of availability_windows and to record what the
-- visitor actually asked for on the resulting calendar_events row.
DROP FUNCTION IF EXISTS public.create_public_booking(text, text, text, text, timestamptz, timestamptz);

CREATE OR REPLACE FUNCTION public.create_public_booking(
  p_name text,
  p_email text,
  p_phone text,
  p_message text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_category service_category DEFAULT NULL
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
  v_category_label text;
BEGIN
  SELECT id INTO v_provider_id FROM public.providers ORDER BY created_at LIMIT 1;
  IF v_provider_id IS NULL THEN
    RAISE EXCEPTION 'no provider configured';
  END IF;

  IF p_name IS NULL OR btrim(p_name) = '' OR p_email IS NULL OR btrim(p_email) = '' THEN
    RAISE EXCEPTION 'name and email are required';
  END IF;

  IF p_starts_at <= now() OR p_ends_at <= p_starts_at THEN
    RAISE EXCEPTION 'invalid time range';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.availability_windows
    WHERE provider_id = v_provider_id
      AND weekday = extract(dow from p_starts_at AT TIME ZONE 'Europe/Prague')::int
      AND start_time <= (p_starts_at AT TIME ZONE 'Europe/Prague')::time
      AND end_time >= (p_ends_at AT TIME ZONE 'Europe/Prague')::time
      AND (p_category IS NULL OR p_category = ANY(categories))
  ) THEN
    RAISE EXCEPTION 'slot outside availability';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.calendar_events
    WHERE provider_id = v_provider_id
      AND status <> 'cancelled'
      AND starts_at < p_ends_at
      AND ends_at > p_starts_at
  ) THEN
    RAISE EXCEPTION 'slot no longer available';
  END IF;

  SELECT id INTO v_client_id FROM public.clients WHERE email = p_email;
  IF v_client_id IS NULL THEN
    INSERT INTO public.clients (name, email, phone)
    VALUES (btrim(p_name), btrim(p_email), nullif(btrim(p_phone), ''))
    RETURNING id INTO v_client_id;
  END IF;

  v_category_label := CASE p_category
    WHEN 'trenink' THEN 'Trénink'
    WHEN 'vyziva' THEN 'Konzultace'
    WHEN 'regenerace' THEN 'Masáž'
    ELSE 'Rezervace'
  END;

  INSERT INTO public.calendar_events (provider_id, client_id, starts_at, ends_at, status, notes)
  VALUES (
    v_provider_id,
    v_client_id,
    p_starts_at,
    p_ends_at,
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

REVOKE ALL ON FUNCTION public.create_public_booking(text, text, text, text, timestamptz, timestamptz, service_category) FROM public;
GRANT EXECUTE ON FUNCTION public.create_public_booking(text, text, text, text, timestamptz, timestamptz, service_category) TO anon, authenticated;
