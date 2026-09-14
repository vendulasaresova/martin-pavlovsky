-- Custom SQL migration file, put your code below! --

ALTER TABLE "training_plan_exercises" ADD COLUMN "rpe_mode" text NOT NULL DEFAULT 'single';--> statement-breakpoint
ALTER TABLE "training_plan_sets" ADD COLUMN "rpe_from" text;--> statement-breakpoint
ALTER TABLE "training_plan_sets" ADD COLUMN "rpe_to" text;--> statement-breakpoint

-- No existing rpe data to backfill (every row is currently null).
ALTER TABLE "training_plan_sets" DROP COLUMN "rpe";
