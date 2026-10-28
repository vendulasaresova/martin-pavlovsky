-- Same body as 0085's order_client_package, with one change: package
-- price/platnost now comes from the service_packages table (0088
-- migration) instead of a hardcoded CASE mirroring lib/packages.ts's
-- PACKAGE_CATALOG — so editing a package in /admin/services actually
-- changes what this charges, instead of needing a matching code change in
-- two more places. Same signature, so a plain CREATE OR REPLACE.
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

  SELECT duration_minutes, price_cents
  INTO v_duration_minutes, v_catalog_price_cents
  FROM public.service_types
  WHERE id = p_service_type_id;

  IF v_catalog_price_cents IS NULL THEN
    RAISE EXCEPTION 'service not found';
  END IF;

  IF p_units IS NOT NULL THEN
    -- Balíček — cena a platnost ze service_packages (admin/services).
    SELECT price_cents, valid_months INTO v_price_cents, v_valid_months
    FROM public.service_packages
    WHERE service_type_id = p_service_type_id AND units = p_units;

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
