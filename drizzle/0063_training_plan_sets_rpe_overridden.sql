-- Custom SQL migration file, put your code below! --

ALTER TABLE "training_plan_sets" ADD COLUMN "rpe_overridden" boolean NOT NULL DEFAULT false;
