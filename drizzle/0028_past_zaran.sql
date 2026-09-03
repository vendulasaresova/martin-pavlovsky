CREATE TABLE "client_consultations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"occurred_at" date NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "client_consultations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "client_consultations" ADD CONSTRAINT "client_consultations_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "client_consultations_select_provider" ON "client_consultations" AS PERMISSIVE FOR SELECT TO "authenticated" USING (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "client_consultations_insert_provider" ON "client_consultations" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "client_consultations_update_provider" ON "client_consultations" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )) WITH CHECK (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "client_consultations_delete_provider" ON "client_consultations" AS PERMISSIVE FOR DELETE TO "authenticated" USING (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));