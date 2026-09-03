-- Custom SQL migration file, put your code below! --

-- Fixes create_client_with_assignment(): `INSERT ... RETURNING` requires the
-- new row to satisfy a SELECT policy on the table, not just the INSERT
-- policy's WITH CHECK. A brand-new clients row has no auth_user_id yet and
-- no client_service_assignments row yet either, so it fails BOTH clients
-- SELECT policies at the instant it's inserted — RETURNING id then throws
-- "new row violates row-level security policy for table clients", even
-- though the INSERT's own WITH CHECK passed. Fix: generate the id up front
-- and insert it explicitly, so we never need RETURNING off this table.
CREATE OR REPLACE FUNCTION public.create_client_with_assignment(
  p_name text,
  p_email text,
  p_phone text,
  p_service_type_id uuid,
  p_price_cents integer
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_provider_id uuid;
  v_client_id uuid := gen_random_uuid();
BEGIN
  SELECT id INTO v_provider_id FROM providers WHERE auth_user_id = auth.uid();
  IF v_provider_id IS NULL THEN
    RAISE EXCEPTION 'not a provider';
  END IF;

  INSERT INTO clients (id, name, email, phone)
  VALUES (v_client_id, p_name, p_email, p_phone);

  INSERT INTO client_service_assignments (client_id, service_type_id, provider_id, price_cents, status)
  VALUES (v_client_id, p_service_type_id, v_provider_id, p_price_cents, 'active');

  RETURN v_client_id;
END;
$$;
