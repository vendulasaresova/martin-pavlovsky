ALTER TABLE "training_plan_exercises" DROP COLUMN IF EXISTS "actual_weight_kg";--> statement-breakpoint
ALTER TABLE "training_plan_exercises" DROP COLUMN IF EXISTS "actual_reps";--> statement-breakpoint
ALTER TABLE "training_plan_exercises" DROP COLUMN IF EXISTS "actual_note";--> statement-breakpoint
ALTER TABLE "training_plan_sets" ADD COLUMN "actual_weight_kg" double precision;--> statement-breakpoint
ALTER TABLE "training_plan_sets" ADD COLUMN "actual_reps" integer;--> statement-breakpoint
ALTER TABLE "training_plan_sets" ADD COLUMN "actual_note" text;
