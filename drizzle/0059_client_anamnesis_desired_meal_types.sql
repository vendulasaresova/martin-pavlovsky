-- Custom SQL migration file, put your code below! --

-- Which meal slots the client wants the new plan to include — distinct
-- from meal_types_per_day (current eating habits). See MEAL_ORDER in
-- src/lib/nutrition-meal-slugs.ts.
ALTER TABLE "client_anamnesis" ADD COLUMN "desired_meal_types" jsonb DEFAULT '[]'::jsonb NOT NULL;