-- Custom SQL migration file, put your code below! --

-- Séries are now auto-numbered from position (see application code), not a
-- free-text label the trainer types — and weight is replaced by rest
-- interval + RPE, per the trainer's own workflow. target_reps becomes
-- optional too: a new série starts empty and is filled in afterward, not
-- required up front.
ALTER TABLE "training_plan_sets" DROP COLUMN "label";
ALTER TABLE "training_plan_sets" DROP COLUMN "target_weight_kg";
ALTER TABLE "training_plan_sets" ALTER COLUMN "target_reps" DROP NOT NULL;
ALTER TABLE "training_plan_sets" ADD COLUMN "rest_interval" text;
ALTER TABLE "training_plan_sets" ADD COLUMN "rpe" text;
