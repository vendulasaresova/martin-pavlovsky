-- Custom SQL migration file, put your code below! --

-- Registers a client for a lecture/workshop. Two entry paths in one
-- function: a signed-in client zone session (current_client_id() resolves,
-- p_name/p_email/p_phone ignored) or a signed-out public-site visitor (no
-- client_id yet — find-or-create by email). NOTE: this deliberately does
-- NOT mirror create_public_booking's (0010 migration) client-insert line —
-- that one omits provider_id, which clients.provider_id being NOT NULL (no
-- default) makes an outright bug for any genuinely new public visitor
-- (confirmed by hand while building this). Fixed here by resolving the
-- lecture's own provider_id first and using it for the new client row.
CREATE OR REPLACE FUNCTION public.register_for_lecture(
  p_lecture_id uuid,
  p_name text DEFAULT NULL,
  p_email text DEFAULT NULL,
  p_phone text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_client_id uuid;
  v_provider_id uuid;
  v_is_published boolean;
  v_starts_at timestamptz;
  v_registration_id uuid;
BEGIN
  SELECT provider_id, is_published, starts_at
  INTO v_provider_id, v_is_published, v_starts_at
  FROM public.lectures
  WHERE id = p_lecture_id;

  IF v_provider_id IS NULL OR v_is_published IS NULL OR v_is_published = false THEN
    RAISE EXCEPTION 'lecture not found';
  END IF;

  IF v_starts_at <= now() THEN
    RAISE EXCEPTION 'registration closed';
  END IF;

  v_client_id := public.current_client_id();

  IF v_client_id IS NULL THEN
    IF p_name IS NULL OR btrim(p_name) = '' OR p_email IS NULL OR btrim(p_email) = '' THEN
      RAISE EXCEPTION 'name and email are required';
    END IF;

    SELECT id INTO v_client_id FROM public.clients WHERE email = p_email;
    IF v_client_id IS NULL THEN
      INSERT INTO public.clients (provider_id, name, email, phone)
      VALUES (v_provider_id, btrim(p_name), btrim(p_email), nullif(btrim(p_phone), ''))
      RETURNING id INTO v_client_id;
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.lecture_registrations
    WHERE lecture_id = p_lecture_id AND client_id = v_client_id
  ) THEN
    RAISE EXCEPTION 'already registered';
  END IF;

  INSERT INTO public.lecture_registrations (lecture_id, client_id)
  VALUES (p_lecture_id, v_client_id)
  RETURNING id INTO v_registration_id;

  RETURN v_registration_id;
END;
$$;

REVOKE ALL ON FUNCTION public.register_for_lecture(uuid, text, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.register_for_lecture(uuid, text, text, text) TO anon, authenticated;