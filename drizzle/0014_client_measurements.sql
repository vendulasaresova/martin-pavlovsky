CREATE TABLE "client_measurements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"measured_at" date NOT NULL,
	"weight_kg" double precision NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "client_measurements" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "client_measurements" ADD CONSTRAINT "client_measurements_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "client_measurements_select_provider" ON "client_measurements" AS PERMISSIVE FOR SELECT TO "authenticated" USING (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "client_measurements_select_client" ON "client_measurements" AS PERMISSIVE FOR SELECT TO "authenticated" USING (client_id = current_client_id());--> statement-breakpoint
CREATE POLICY "client_measurements_insert_provider" ON "client_measurements" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "client_measurements_delete_provider" ON "client_measurements" AS PERMISSIVE FOR DELETE TO "authenticated" USING (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));