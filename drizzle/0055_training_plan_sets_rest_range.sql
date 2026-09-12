-- Custom SQL migration file, put your code below! --

-- Rest interval becomes a from–to range in seconds (m:ss each end), plus
-- whether this série's rest was individually edited — see
-- updateTrainingSet's cascade-forward-unless-overridden logic.
ALTER TABLE "training_plan_sets" ADD COLUMN "rest_from_seconds" integer;
ALTER TABLE "training_plan_sets" ADD COLUMN "rest_to_seconds" integer;
ALTER TABLE "training_plan_sets" ADD COLUMN "rest_interval_overridden" boolean NOT NULL DEFAULT false;

-- Carry forward any existing free-text "m:ss" rest_interval value as a
-- single-point range (from = to) before the column disappears.
UPDATE "training_plan_sets"
SET
  "rest_from_seconds" = split_part("rest_interval", ':', 1)::integer * 60
    + split_part("rest_interval", ':', 2)::integer,
  "rest_to_seconds" = split_part("rest_interval", ':', 1)::integer * 60
    + split_part("rest_interval", ':', 2)::integer
WHERE "rest_interval" ~ '^[0-9]+:[0-9]+$';

ALTER TABLE "training_plan_sets" DROP COLUMN "rest_interval";
