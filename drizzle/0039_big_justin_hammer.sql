CREATE TYPE "public"."time_of_day" AS ENUM('rano', 'odpoledne', 'vecer');--> statement-breakpoint
CREATE TABLE "client_training_schedule" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"date" date NOT NULL,
	"training_plan_id" uuid,
	"time_of_day" time_of_day,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "client_training_schedule_client_id_date_unique" UNIQUE("client_id","date")
);
--> statement-breakpoint
ALTER TABLE "client_training_schedule" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "training_plans" ADD COLUMN "focus" text;--> statement-breakpoint
ALTER TABLE "client_training_schedule" ADD CONSTRAINT "client_training_schedule_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_training_schedule" ADD CONSTRAINT "client_training_schedule_training_plan_id_training_plans_id_fk" FOREIGN KEY ("training_plan_id") REFERENCES "public"."training_plans"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "client_training_schedule_select_provider" ON "client_training_schedule" AS PERMISSIVE FOR SELECT TO "authenticated" USING (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "client_training_schedule_select_client" ON "client_training_schedule" AS PERMISSIVE FOR SELECT TO "authenticated" USING (client_id = current_client_id());--> statement-breakpoint
CREATE POLICY "client_training_schedule_insert_provider" ON "client_training_schedule" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "client_training_schedule_update_provider" ON "client_training_schedule" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )) WITH CHECK (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "client_training_schedule_delete_provider" ON "client_training_schedule" AS PERMISSIVE FOR DELETE TO "authenticated" USING (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "client_training_schedule_insert_client" ON "client_training_schedule" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (client_id = current_client_id());--> statement-breakpoint
CREATE POLICY "client_training_schedule_update_client" ON "client_training_schedule" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (client_id = current_client_id()) WITH CHECK (client_id = current_client_id());