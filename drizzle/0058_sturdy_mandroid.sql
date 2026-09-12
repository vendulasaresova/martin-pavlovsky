CREATE TABLE "exercise_library" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"muscle_group" text NOT NULL,
	"equipment" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "exercise_library" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "payments" ALTER COLUMN "assignment_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "training_plan_sets" ALTER COLUMN "target_reps" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "lecture_registrations" ADD COLUMN "paid_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "lectures" ADD COLUMN "takeaways" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "nutrition_plan_meal_targets" ADD COLUMN "protein_g" integer;--> statement-breakpoint
ALTER TABLE "nutrition_plan_meal_targets" ADD COLUMN "carb_g" integer;--> statement-breakpoint
ALTER TABLE "nutrition_plan_meal_targets" ADD COLUMN "fat_g" integer;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "lecture_registration_id" uuid;--> statement-breakpoint
ALTER TABLE "training_plan_sets" ADD COLUMN "is_warmup" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "training_plan_sets" ADD COLUMN "rest_from_seconds" integer;--> statement-breakpoint
ALTER TABLE "training_plan_sets" ADD COLUMN "rest_to_seconds" integer;--> statement-breakpoint
ALTER TABLE "training_plan_sets" ADD COLUMN "rest_interval_overridden" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "training_plan_sets" ADD COLUMN "rpe" text;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_lecture_registration_id_lecture_registrations_id_fk" FOREIGN KEY ("lecture_registration_id") REFERENCES "public"."lecture_registrations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "training_plan_sets" DROP COLUMN "label";--> statement-breakpoint
ALTER TABLE "training_plan_sets" DROP COLUMN "target_weight_kg";--> statement-breakpoint
CREATE POLICY "payments_insert_client_lecture" ON "payments" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (lecture_registration_id in (
        select id from lecture_registrations where client_id = current_client_id()
      ));--> statement-breakpoint
CREATE POLICY "payments_select_client_lecture" ON "payments" AS PERMISSIVE FOR SELECT TO "authenticated" USING (lecture_registration_id in (
        select id from lecture_registrations where client_id = current_client_id()
      ));--> statement-breakpoint
CREATE POLICY "payments_select_provider_lecture" ON "payments" AS PERMISSIVE FOR SELECT TO "authenticated" USING (lecture_registration_id in (
        select id from lecture_registrations
        where lecture_id in (
          select id from lectures
          where provider_id in (select id from providers where auth_user_id = auth.uid())
        )
      ));--> statement-breakpoint
CREATE POLICY "exercise_library_select_authenticated" ON "exercise_library" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "exercise_library_insert_authenticated" ON "exercise_library" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "exercise_library_update_authenticated" ON "exercise_library" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);