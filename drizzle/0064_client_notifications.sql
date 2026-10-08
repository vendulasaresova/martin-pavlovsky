-- Custom SQL migration file, put your code below! --

CREATE TABLE "client_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL REFERENCES "clients"("id") ON DELETE CASCADE,
	"type" text NOT NULL,
	"body" text,
	"link" text,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
ALTER TABLE "client_notifications" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

CREATE POLICY "client_notifications_select_client" ON "client_notifications"
  AS PERMISSIVE FOR SELECT TO "authenticated"
  USING (client_id = current_client_id());--> statement-breakpoint

CREATE POLICY "client_notifications_insert_provider" ON "client_notifications"
  AS PERMISSIVE FOR INSERT TO "authenticated"
  WITH CHECK (client_id IN (
    SELECT id FROM clients WHERE provider_id IN (SELECT id FROM providers WHERE auth_user_id = auth.uid())
  ));--> statement-breakpoint

CREATE POLICY "client_notifications_insert_client" ON "client_notifications"
  AS PERMISSIVE FOR INSERT TO "authenticated"
  WITH CHECK (client_id = current_client_id());--> statement-breakpoint

CREATE POLICY "client_notifications_update_client" ON "client_notifications"
  AS PERMISSIVE FOR UPDATE TO "authenticated"
  USING (client_id = current_client_id())
  WITH CHECK (client_id = current_client_id());
