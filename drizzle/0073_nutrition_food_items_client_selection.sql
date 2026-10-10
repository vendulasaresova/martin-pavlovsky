-- Client's own "I'm using this today" pick on the meal food table, plus a
-- table for saving that exact pick as a reusable "oblíbená kombinace" —
-- see schema.ts's comments on nutritionPlanFoodItems.selectedByClient and
-- clientNutritionFavorites for the reasoning.

ALTER TABLE nutrition_plan_food_items
  ADD COLUMN IF NOT EXISTS selected_by_client boolean NOT NULL DEFAULT false;

CREATE TABLE "client_nutrition_favorites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"assignment_id" uuid NOT NULL,
	"meal_type" text NOT NULL,
	"name" text NOT NULL,
	"items" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "client_nutrition_favorites" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "client_nutrition_favorites" ADD CONSTRAINT "client_nutrition_favorites_assignment_id_client_service_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."client_service_assignments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "client_nutrition_favorites_select_provider" ON "client_nutrition_favorites" AS PERMISSIVE FOR SELECT TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "client_nutrition_favorites_select_client" ON "client_nutrition_favorites" AS PERMISSIVE FOR SELECT TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      ));--> statement-breakpoint
CREATE POLICY "client_nutrition_favorites_insert_client" ON "client_nutrition_favorites" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      ));--> statement-breakpoint
CREATE POLICY "client_nutrition_favorites_delete_client" ON "client_nutrition_favorites" AS PERMISSIVE FOR DELETE TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      ));
