CREATE TABLE "nutrition_foods" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"macro" text NOT NULL,
	"name" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "nutrition_foods" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "nutrition_plan_food_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"food_id" uuid NOT NULL,
	"meal_type" text NOT NULL,
	"score" integer,
	"portion_note" text,
	"grams" integer NOT NULL,
	"energy_kcal" integer NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "nutrition_plan_food_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "nutrition_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"assignment_id" uuid NOT NULL,
	"title" text DEFAULT 'Výživový přehled' NOT NULL,
	"subtitle" text,
	"daily_kcal" integer NOT NULL,
	"protein_g" integer NOT NULL,
	"carb_g" integer NOT NULL,
	"fat_g" integer NOT NULL,
	"meals" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "nutrition_plans_assignment_id_unique" UNIQUE("assignment_id")
);
--> statement-breakpoint
ALTER TABLE "nutrition_plans" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "nutrition_recipes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"meal_type" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "nutrition_recipes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "nutrition_substitutions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ingredient_name" text NOT NULL,
	"change_note" text NOT NULL,
	"weight_before_g" integer NOT NULL,
	"weight_after_g" integer NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "nutrition_substitutions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "nutrition_plan_food_items" ADD CONSTRAINT "nutrition_plan_food_items_plan_id_nutrition_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."nutrition_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nutrition_plan_food_items" ADD CONSTRAINT "nutrition_plan_food_items_food_id_nutrition_foods_id_fk" FOREIGN KEY ("food_id") REFERENCES "public"."nutrition_foods"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nutrition_plans" ADD CONSTRAINT "nutrition_plans_assignment_id_client_service_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."client_service_assignments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "nutrition_foods_select_authenticated" ON "nutrition_foods" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "nutrition_plan_food_items_select_provider" ON "nutrition_plan_food_items" AS PERMISSIVE FOR SELECT TO "authenticated" USING (plan_id in (
        select id from nutrition_plans where assignment_id in (
          select id from client_service_assignments
          where provider_id in (select id from providers where auth_user_id = auth.uid())
        )
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plan_food_items_select_client" ON "nutrition_plan_food_items" AS PERMISSIVE FOR SELECT TO "authenticated" USING (plan_id in (
        select id from nutrition_plans where assignment_id in (
          select id from client_service_assignments where client_id = current_client_id()
        )
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plan_food_items_insert_provider" ON "nutrition_plan_food_items" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (plan_id in (
        select id from nutrition_plans where assignment_id in (
          select id from client_service_assignments
          where provider_id in (select id from providers where auth_user_id = auth.uid())
        )
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plan_food_items_update_provider" ON "nutrition_plan_food_items" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (plan_id in (
        select id from nutrition_plans where assignment_id in (
          select id from client_service_assignments
          where provider_id in (select id from providers where auth_user_id = auth.uid())
        )
      )) WITH CHECK (plan_id in (
        select id from nutrition_plans where assignment_id in (
          select id from client_service_assignments
          where provider_id in (select id from providers where auth_user_id = auth.uid())
        )
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plans_select_provider" ON "nutrition_plans" AS PERMISSIVE FOR SELECT TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plans_select_client" ON "nutrition_plans" AS PERMISSIVE FOR SELECT TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plans_insert_provider" ON "nutrition_plans" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "nutrition_plans_update_provider" ON "nutrition_plans" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )) WITH CHECK (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "nutrition_recipes_select_authenticated" ON "nutrition_recipes" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "nutrition_substitutions_select_authenticated" ON "nutrition_substitutions" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
ALTER POLICY "events_select_client" ON "calendar_events" TO authenticated USING (client_id = current_client_id());--> statement-breakpoint
ALTER POLICY "assignments_select_client" ON "client_service_assignments" TO authenticated USING (client_id = current_client_id());