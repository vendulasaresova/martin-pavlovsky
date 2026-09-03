CREATE TABLE "nutrition_plan_meal_targets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"assignment_id" uuid NOT NULL,
	"meal_type" text NOT NULL,
	"pct_of_daily" integer NOT NULL,
	"required_score" integer,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "nutrition_plan_meal_targets" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- Dev-fixture plans predate the mealTargetId structure and can't be cleanly
-- migrated (old coarse "Večeře" target doesn't map 1:1 onto the new split
-- "Studená"/"Teplá" targets) — deleting them per the approved makeover plan;
-- cascades to their food items. Rebuilt through the new admin editor after.
DELETE FROM "nutrition_plans";
--> statement-breakpoint
ALTER TABLE "nutrition_plan_food_items" DROP CONSTRAINT "nutrition_plan_food_items_plan_id_nutrition_plans_id_fk";
--> statement-breakpoint
ALTER TABLE "nutrition_plan_food_items" ALTER COLUMN "meal_type" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "nutrition_plans" ALTER COLUMN "meals" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "nutrition_plan_food_items" ADD COLUMN "meal_target_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "nutrition_plan_food_items" ADD COLUMN "assignment_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "nutrition_plan_meal_targets" ADD CONSTRAINT "nutrition_plan_meal_targets_plan_id_nutrition_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."nutrition_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nutrition_plan_meal_targets" ADD CONSTRAINT "nutrition_plan_meal_targets_assignment_id_client_service_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."client_service_assignments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nutrition_plan_food_items" ADD CONSTRAINT "nutrition_plan_food_items_meal_target_id_nutrition_plan_meal_targets_id_fk" FOREIGN KEY ("meal_target_id") REFERENCES "public"."nutrition_plan_meal_targets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nutrition_plan_food_items" ADD CONSTRAINT "nutrition_plan_food_items_assignment_id_client_service_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."client_service_assignments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- Old policies still reference plan_id, so they must be repointed at
-- assignment_id before the column can be dropped.
ALTER POLICY "nutrition_plan_food_items_select_provider" ON "nutrition_plan_food_items" TO authenticated USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
ALTER POLICY "nutrition_plan_food_items_select_client" ON "nutrition_plan_food_items" TO authenticated USING (assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      ));--> statement-breakpoint
ALTER POLICY "nutrition_plan_food_items_insert_provider" ON "nutrition_plan_food_items" TO authenticated WITH CHECK (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
ALTER POLICY "nutrition_plan_food_items_update_provider" ON "nutrition_plan_food_items" TO authenticated USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )) WITH CHECK (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
ALTER TABLE "nutrition_plan_food_items" DROP COLUMN "plan_id";--> statement-breakpoint
CREATE POLICY "nutrition_foods_insert_authenticated" ON "nutrition_foods" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "nutrition_foods_update_authenticated" ON "nutrition_foods" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "nutrition_plan_food_items_delete_provider" ON "nutrition_plan_food_items" AS PERMISSIVE FOR DELETE TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plan_meal_targets_select_provider" ON "nutrition_plan_meal_targets" AS PERMISSIVE FOR SELECT TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plan_meal_targets_select_client" ON "nutrition_plan_meal_targets" AS PERMISSIVE FOR SELECT TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plan_meal_targets_insert_provider" ON "nutrition_plan_meal_targets" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plan_meal_targets_update_provider" ON "nutrition_plan_meal_targets" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )) WITH CHECK (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plan_meal_targets_delete_provider" ON "nutrition_plan_meal_targets" AS PERMISSIVE FOR DELETE TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));
