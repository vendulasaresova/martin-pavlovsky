CREATE TABLE "client_anamnesis" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"birth_date" date,
	"sex" text,
	"height_cm" integer,
	"current_weight_kg" double precision,
	"waist_cm" double precision,
	"hip_cm" double precision,
	"primary_goal" text,
	"target_weight_kg" double precision,
	"secondary_goals" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"health_issues" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"health_issues_other" text,
	"medications" text,
	"supplements" text,
	"supplements_monthly_cost_czk" integer,
	"family_history_exists" boolean,
	"family_history_types" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"family_history_detail" text,
	"allergies" text,
	"intolerances" text,
	"diet_direction" text,
	"diet_direction_other" text,
	"past_diets" text,
	"past_diets_experience" text,
	"work_type" text,
	"shift_work" text,
	"sleep_time" time,
	"wake_time" time,
	"sleep_quality" text,
	"exercise_frequency" text,
	"sports" text,
	"training_frequency_per_week" integer,
	"meal_regularity" text,
	"meal_types_per_day" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"where_eats" text,
	"eating_out_frequency" text,
	"breakfast_description" text,
	"morning_snack_description" text,
	"lunch_description" text,
	"afternoon_snack_description" text,
	"dinner_description" text,
	"second_dinner_description" text,
	"unwanted_foods" text,
	"fluid_intake_liters" double precision,
	"coffee_type" text,
	"coffee_cups_per_day" integer,
	"alcohol_frequency" text,
	"smoking" text,
	"why_now" text,
	"commitment_level" text,
	"found_via" text,
	"additional_notes" text,
	"admin_notes" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "client_anamnesis_client_id_unique" UNIQUE("client_id")
);
--> statement-breakpoint
ALTER TABLE "client_anamnesis" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "client_anamnesis" ADD CONSTRAINT "client_anamnesis_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "client_anamnesis_select_provider" ON "client_anamnesis" AS PERMISSIVE FOR SELECT TO "authenticated" USING (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "client_anamnesis_select_client" ON "client_anamnesis" AS PERMISSIVE FOR SELECT TO "authenticated" USING (client_id = current_client_id());--> statement-breakpoint
CREATE POLICY "client_anamnesis_insert_provider" ON "client_anamnesis" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "client_anamnesis_update_provider" ON "client_anamnesis" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )) WITH CHECK (client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));