-- Custom SQL migration file, put your code below! --

-- Lets a client book directly off the service_types catalog (Ceník) instead
-- of being limited to services the provider already assigned them — the
-- "Služba" picker in BookingSheet now lists every catalog item, not just
-- client_service_assignments rows. Booking a service for the first time is,
-- functionally, signing up for it: this reuses an existing active
-- assignment for (client, service) if one exists, otherwise creates one on
-- the fly with the price snapshotted from service_types — same price-freeze
-- behavior as the admin's manual createAssignment (admin/clients/actions.ts)
-- — so payments, the Platby page, and Výživa/Trénink gating all keep working
-- unchanged with zero special-casing. Slot validation below is otherwise
-- identical to create_client_booking (0022/0024 migrations).
CREATE OR REPLACE FUNCTION public.create_client_booking_for_service(
  p_service_type_id uuid,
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
  v_assignment_id uuid;
  v_price_cents integer;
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

  IF NOT EXISTS (SELECT 1 FROM public.service_types WHERE id = p_service_type_id) THEN
    RAISE EXCEPTION 'service not found';
  END IF;

  SELECT id INTO v_assignment_id
  FROM public.client_service_assignments
  WHERE client_id = v_client_id
    AND service_type_id = p_service_type_id
    AND status = 'active'
  LIMIT 1;

  IF v_assignment_id IS NULL THEN
    SELECT price_cents INTO v_price_cents
    FROM public.service_types
    WHERE id = p_service_type_id;

    INSERT INTO public.client_service_assignments (
      client_id, service_type_id, provider_id, price_cents, status
    )
    VALUES (v_client_id, p_service_type_id, v_provider_id, v_price_cents, 'active')
    RETURNING id INTO v_assignment_id;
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
    v_provider_id, v_client_id, p_service_type_id, v_assignment_id, p_starts_at, p_ends_at, 'booked',
    nullif(btrim(p_message), '')
  )
  RETURNING id INTO v_event_id;

  RETURN v_event_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_client_booking_for_service(uuid, timestamptz, timestamptz, text) FROM public;
GRANT EXECUTE ON FUNCTION public.create_client_booking_for_service(uuid, timestamptz, timestamptz, text) TO authenticated;