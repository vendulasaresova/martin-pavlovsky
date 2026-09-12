-- Custom SQL migration file, put your code below! --

-- A série is either a warm-up ("W", excluded from numbering) or a working
-- set (numbered by position among the other working sets) — see
-- application code for the numbering logic.
ALTER TABLE "training_plan_sets" ADD COLUMN "is_warmup" boolean NOT NULL DEFAULT false;
