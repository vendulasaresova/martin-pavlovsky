-- clients previously had no direct link to the provider that owns them —
-- "is my client" was derived entirely from having ≥1 client_service_assignments
-- row with that provider. That meant a freshly inserted clients row (before
-- any assignment exists) failed every SELECT policy on the table, including
-- for the provider who just created it — see the 0005 migration's comment for
-- the RETURNING workaround this forced. It's also why client creation and
-- "assign a first service" were bolted into one atomic RPC instead of two
-- normal, independent steps. Giving clients a real provider_id fixes both:
-- ownership no longer depends on assignments existing, and a client can be
-- created bare, with services added afterward whenever, same as any other
-- CRM/booking system.
ALTER TABLE "clients" ADD COLUMN "provider_id" uuid;--> statement-breakpoint

UPDATE "clients" c SET provider_id = (
  SELECT csa.provider_id FROM client_service_assignments csa
  WHERE csa.client_id = c.id
  LIMIT 1
);--> statement-breakpoint

ALTER TABLE "clients" ALTER COLUMN "provider_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "clients" ADD CONSTRAINT "clients_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint

ALTER POLICY "clients_select_provider" ON "clients" TO authenticated USING (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint
ALTER POLICY "clients_insert_provider" ON "clients" TO authenticated WITH CHECK (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint
ALTER POLICY "clients_update_provider" ON "clients" TO authenticated USING (provider_id in (select id from providers where auth_user_id = auth.uid())) WITH CHECK (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint

-- No longer needed — client creation is now a plain single-table insert
-- (see admin/clients/actions.ts createNewClient), and adding services is a
-- separate, repeatable step via createAssignment, same as adding any other
-- assignment after the fact.
DROP FUNCTION IF EXISTS public.create_client_with_assignment(text, text, text, uuid, integer);
