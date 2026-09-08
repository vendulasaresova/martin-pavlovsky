-- Custom SQL migration file, put your code below! --

-- Backfill start_date for rows created before this migration (recurrence_unit
-- defaulted to 'week', interval_weeks to 1 — i.e. "every single week",
-- matching their original behavior exactly). 2023-12-31 was a Sunday
-- (dow 0), safely before any real data, so `DATE '2023-12-31' + weekday`
-- lands on a date whose day-of-week equals the row's existing `weekday`
-- column — required for the interval-matching arithmetic below to keep
-- selecting the same weekday it always did.
UPDATE public.availability_windows
SET start_date = DATE '2023-12-31' + weekday
WHERE start_date IS NULL;

ALTER TABLE public.availability_windows ALTER COLUMN start_date SET NOT NULL;

-- get_public_available_slots and create_public_booking now match a block by
-- its recurrence (startDate/recurrenceUnit/intervalWeeks/endDate) instead of
-- a fixed weekday — 'day' blocks apply every day in range; 'week' blocks
-- apply every intervalWeeks weeks on startDate's weekday, which stepping in
-- exact multiples of 7 days preserves automatically. Signatures are
-- unchanged from 0043, so grants carry over — no REVOKE/GRANT needed.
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
     AND d.day >= aw.start_date
     AND (aw.end_date IS NULL OR d.day <= aw.end_date)
     AND (
       aw.recurrence_unit = 'day'
       OR (d.day - aw.start_date) % (7 * aw.interval_weeks) = 0
     )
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
  v_start_date date;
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
