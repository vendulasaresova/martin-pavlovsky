-- Custom SQL migration file, put your code below! --

ALTER TABLE "training_plan_exercises" ADD COLUMN "reps_mode" text NOT NULL DEFAULT 'single';--> statement-breakpoint
ALTER TABLE "training_plan_exercises" ADD COLUMN "rest_mode" text NOT NULL DEFAULT 'range';--> statement-breakpoint
ALTER TABLE "training_plan_sets" ADD COLUMN "reps_from" integer;--> statement-breakpoint
ALTER TABLE "training_plan_sets" ADD COLUMN "reps_to" integer;--> statement-breakpoint

-- Backfill from the old free-text target_reps into the new numeric columns.
UPDATE "training_plan_sets"
SET "reps_from" = split_part("target_reps", '-', 1)::integer,
    "reps_to" = split_part("target_reps", '-', 2)::integer
WHERE "target_reps" ~ '^[0-9]+-[0-9]+$';--> statement-breakpoint

UPDATE "training_plan_sets"
SET "reps_from" = "target_reps"::integer
WHERE "target_reps" ~ '^[0-9]+$';--> statement-breakpoint

-- An exercise with any AMRAP-tagged série switches to amrap mode (numeric
-- reps_from/reps_to stay null for it — amrap mode never uses them).
UPDATE "training_plan_exercises" e
SET "reps_mode" = 'amrap'
WHERE EXISTS (
  SELECT 1 FROM "training_plan_sets" s
  WHERE s."exercise_id" = e."id" AND s."target_reps" ILIKE '%amrap%'
);--> statement-breakpoint

-- An exercise with any od-do shaped série switches to range mode (unless
-- already flagged amrap above).
UPDATE "training_plan_exercises" e
SET "reps_mode" = 'range'
WHERE e."reps_mode" <> 'amrap'
AND EXISTS (
  SELECT 1 FROM "training_plan_sets" s
  WHERE s."exercise_id" = e."id" AND s."target_reps" ~ '^[0-9]+-[0-9]+$'
);--> statement-breakpoint

ALTER TABLE "training_plan_sets" DROP COLUMN "target_reps";
