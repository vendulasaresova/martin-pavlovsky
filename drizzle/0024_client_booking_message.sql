-- Custom SQL migration file, put your code below! --

-- Lets a client attach an optional free-text message when booking from the
-- client zone, same as the public booking flow already does (see
-- create_public_booking, 0010 migration) — stored straight into
-- calendar_events.notes.
DROP FUNCTION IF EXISTS public.create_client_booking(uuid, timestamptz, timestamptz);

CREATE OR REPLACE FUNCTION public.create_client_booking(
  p_assignment_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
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
  v_service_type_id uuid;
  v_event_id uuid;
BEGIN
  v_client_id := public.current_client_id();
  IF v_client_id IS NULL THEN
    RAISE EXCEPTION 'not a client';
  END IF;

  SELECT provider_id, service_type_id INTO v_provider_id, v_service_type_id
  FROM public.client_service_assignments
  WHERE id = p_assignment_id AND client_id = v_client_id;

  IF v_provider_id IS NULL THEN
    RAISE EXCEPTION 'assignment not found';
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

  INSERT INTO public.calendar_events (
    provider_id, client_id, service_type_id, assignment_id, starts_at, ends_at, status, notes
  )
  VALUES (
    v_provider_id, v_client_id, v_service_type_id, p_assignment_id, p_starts_at, p_ends_at, 'booked',
    nullif(btrim(p_message), '')
  )
  RETURNING id INTO v_event_id;

  RETURN v_event_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_client_booking(uuid, timestamptz, timestamptz, text) FROM public;
GRANT EXECUTE ON FUNCTION public.create_client_booking(uuid, timestamptz, timestamptz, text) TO authenticated;
