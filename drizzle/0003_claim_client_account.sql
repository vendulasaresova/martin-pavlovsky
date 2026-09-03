-- Custom SQL migration file, put your code below! --

-- Links the currently-authenticated user to the clients row that was
-- pre-created for them (matched by email), completing an invite accepted
-- via /auth/confirm. SECURITY DEFINER + a narrow, hardcoded WHERE clause
-- (own email, not already claimed) instead of a general "clients can update
-- their own auth_user_id" RLS policy — the function fully controls what can
-- change, so there's nothing broader left sitting on the table to reason about.
CREATE OR REPLACE FUNCTION public.claim_client_account()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_client_id uuid;
BEGIN
  UPDATE public.clients
  SET auth_user_id = auth.uid()
  WHERE email = auth.email() AND auth_user_id IS NULL
  RETURNING id INTO v_client_id;

  IF v_client_id IS NULL THEN
    RAISE EXCEPTION 'no matching invite found for this email';
  END IF;

  RETURN v_client_id;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_client_account() FROM public;
GRANT EXECUTE ON FUNCTION public.claim_client_account() TO authenticated;
