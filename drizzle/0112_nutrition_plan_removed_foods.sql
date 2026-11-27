-- Foods Martin removed from one jídlo on purpose (an allergy, vegan, "this
-- client won't eat it"). A jídlo starts pre-seeded with the whole food
-- catalog, and the client's meal page tops it up with any catalog food it's
-- missing (backfillMissingMealFoodItems), so a food the shared catalog grows
-- later reaches every plan. Without a record of what was removed on
-- purpose, that top-up couldn't tell a removed food from a new one and put
-- it straight back. deleteNutritionFoodItem writes a row here,
-- addNutritionFoodItem ("přidat zpět") deletes it, the top-up skips these.
CREATE TABLE IF NOT EXISTS "nutrition_plan_removed_foods" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "meal_target_id" uuid NOT NULL REFERENCES "nutrition_plan_meal_targets"("id") ON DELETE cascade,
  "assignment_id" uuid NOT NULL REFERENCES "client_service_assignments"("id") ON DELETE cascade,
  "food_id" uuid NOT NULL REFERENCES "nutrition_foods"("id") ON DELETE cascade,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "nutrition_plan_removed_foods_meal_target_food_unique" UNIQUE ("meal_target_id", "food_id")
);--> statement-breakpoint
ALTER TABLE "nutrition_plan_removed_foods" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "nutrition_plan_removed_foods_select_provider" ON "nutrition_plan_removed_foods" AS PERMISSIVE FOR SELECT TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plan_removed_foods_select_client" ON "nutrition_plan_removed_foods" AS PERMISSIVE FOR SELECT TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plan_removed_foods_insert_provider" ON "nutrition_plan_removed_foods" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plan_removed_foods_update_provider" ON "nutrition_plan_removed_foods" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )) WITH CHECK (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plan_removed_foods_delete_provider" ON "nutrition_plan_removed_foods" AS PERMISSIVE FOR DELETE TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));
