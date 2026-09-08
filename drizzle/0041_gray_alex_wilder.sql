CREATE TABLE "client_goal_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"primary_goal" text,
	"target_weight_kg" double precision,
	"changed_by" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "client_goal_history" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "nutrition_plan_macro_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"assignment_id" uuid NOT NULL,
	"title" text NOT NULL,
	"subtitle" text,
	"daily_kcal" integer NOT NULL,
	"protein_g" integer NOT NULL,
	"carb_g" integer NOT NULL,
	"fat_g" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "nutrition_plan_macro_history" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "client_goal_history" ADD CONSTRAINT "client_goal_history_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nutrition_plan_macro_history" ADD CONSTRAINT "nutrition_plan_macro_history_plan_id_nutrition_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."nutrition_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nutrition_plan_macro_history" ADD CONSTRAINT "nutrition_plan_macro_history_assignment_id_client_service_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."client_service_assignments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "client_goal_history_select_provider" ON "client_goal_history" AS PERMISSIVE FOR SELECT TO "authenticated" USING (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "client_goal_history_select_client" ON "client_goal_history" AS PERMISSIVE FOR SELECT TO "authenticated" USING (client_id = current_client_id());--> statement-breakpoint
CREATE POLICY "client_goal_history_insert_provider" ON "client_goal_history" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "client_goal_history_insert_client" ON "client_goal_history" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (client_id = current_client_id());--> statement-breakpoint
CREATE POLICY "nutrition_plan_macro_history_select_provider" ON "nutrition_plan_macro_history" AS PERMISSIVE FOR SELECT TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plan_macro_history_select_client" ON "nutrition_plan_macro_history" AS PERMISSIVE FOR SELECT TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plan_macro_history_insert_provider" ON "nutrition_plan_macro_history" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plan_macro_history_update_provider" ON "nutrition_plan_macro_history" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )) WITH CHECK (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plan_macro_history_delete_provider" ON "nutrition_plan_macro_history" AS PERMISSIVE FOR DELETE TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));