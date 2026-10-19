-- Platnost balíčku (např. 10 tréninků do 4 měsíců): poslední den, kdy z
-- balíčku jde rezervovat. NULL = bez omezení (dosavadní chování, cyklické
-- služby). Rezervace s datem po platnosti si propadlý balíček nevezme a
-- spadne na další volný balíček, případně na nový záznam bez omezení, takže
-- propadlé jednotky se nikdy nečerpají potichu.
ALTER TABLE "client_service_assignments" ADD COLUMN "valid_until" date;--> statement-breakpoint

-- Both booking RPCs below are 0071's definitions unchanged except for the
-- one added valid_until condition in the package lookup.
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
  -- Balíček (units set) s volnou konzultací má přednost před záznamem bez
  -- omezení (units NULL). Mezi balíčky vyhrává nejstarší. Zrušené události se
  -- do obsazení nepočítají.
  SELECT a.id INTO v_assignment_id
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

  -- Balíček (units set) s volnou konzultací má přednost před záznamem bez
  -- omezení (units NULL). Mezi balíčky vyhrává nejstarší. Zrušené události se
  -- do obsazení nepočítají.
  SELECT a.id INTO v_assignment_id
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
