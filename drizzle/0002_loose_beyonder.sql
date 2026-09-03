ALTER TABLE "calendar_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "client_service_assignments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "clients" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "providers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "service_types" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "events_select_provider" ON "calendar_events" AS PERMISSIVE FOR SELECT TO "authenticated" USING (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "events_insert_provider" ON "calendar_events" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "events_update_provider" ON "calendar_events" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (provider_id in (select id from providers where auth_user_id = auth.uid())) WITH CHECK (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "assignments_select_provider" ON "client_service_assignments" AS PERMISSIVE FOR SELECT TO "authenticated" USING (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "assignments_insert_provider" ON "client_service_assignments" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "assignments_update_provider" ON "client_service_assignments" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (provider_id in (select id from providers where auth_user_id = auth.uid())) WITH CHECK (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "clients_select_own" ON "clients" AS PERMISSIVE FOR SELECT TO "authenticated" USING (auth_user_id = auth.uid());--> statement-breakpoint
CREATE POLICY "clients_select_provider" ON "clients" AS PERMISSIVE FOR SELECT TO "authenticated" USING (exists (
        select 1 from client_service_assignments csa
        join providers p on p.id = csa.provider_id
        where csa.client_id = clients.id and p.auth_user_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "clients_insert_provider" ON "clients" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (exists (select 1 from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "clients_update_provider" ON "clients" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (exists (
        select 1 from client_service_assignments csa
        join providers p on p.id = csa.provider_id
        where csa.client_id = clients.id and p.auth_user_id = auth.uid()
      )) WITH CHECK (exists (
        select 1 from client_service_assignments csa
        join providers p on p.id = csa.provider_id
        where csa.client_id = clients.id and p.auth_user_id = auth.uid()
      ));--> statement-breakpoint
CREATE POLICY "providers_select_own" ON "providers" AS PERMISSIVE FOR SELECT TO "authenticated" USING (auth_user_id = auth.uid());--> statement-breakpoint
CREATE POLICY "service_types_select_authenticated" ON "service_types" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint

-- Atomically creates a client + their first service assignment. Runs as
-- SECURITY INVOKER (the caller's own RLS applies to both inserts), so this
-- is just "clients + client_service_assignments inserts in one transaction",
-- replacing the Drizzle db.transaction() call that a raw Postgres connection
-- could do directly. If the assignment insert fails (bad service_type_id,
-- RLS check, etc.) the whole function aborts and the client insert rolls
-- back with it — no orphaned client row to clean up.
CREATE OR REPLACE FUNCTION create_client_with_assignment(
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
  v_client_id uuid;
BEGIN
  SELECT id INTO v_provider_id FROM providers WHERE auth_user_id = auth.uid();
  IF v_provider_id IS NULL THEN
    RAISE EXCEPTION 'not a provider';
  END IF;

  INSERT INTO clients (name, email, phone)
  VALUES (p_name, p_email, p_phone)
  RETURNING id INTO v_client_id;

  INSERT INTO client_service_assignments (client_id, service_type_id, provider_id, price_cents, status)
  VALUES (v_client_id, p_service_type_id, v_provider_id, p_price_cents, 'active');

  RETURN v_client_id;
END;
$$;