-- Custom SQL migration file, put your code below! --

-- assignments_select_client and events_select_client (0006) each subquery
-- `clients` to find the caller's own client_id. But `clients`' own policies
-- (clients_select_provider, clients_update_provider) subquery
-- `client_service_assignments` right back — so a `clients` subquery inside
-- a client_service_assignments policy closes the loop and Postgres throws
-- "infinite recursion detected in policy for relation clients".
--
-- Fix: resolve the caller's client_id through a SECURITY DEFINER function.
-- Running as the function owner bypasses RLS for just this one lookup, so
-- it never re-enters `clients`' policies and the cycle can't form.
CREATE OR REPLACE FUNCTION public.current_client_id()
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  SELECT id FROM public.clients WHERE auth_user_id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.current_client_id() FROM public;
GRANT EXECUTE ON FUNCTION public.current_client_id() TO authenticated;

DROP POLICY IF EXISTS "assignments_select_client" ON "client_service_assignments";
CREATE POLICY "assignments_select_client" ON "client_service_assignments" AS PERMISSIVE FOR SELECT TO "authenticated" USING (client_id = current_client_id());

DROP POLICY IF EXISTS "events_select_client" ON "calendar_events";
CREATE POLICY "events_select_client" ON "calendar_events" AS PERMISSIVE FOR SELECT TO "authenticated" USING (client_id = current_client_id());
