-- Custom SQL migration file, put your code below! --

ALTER TABLE "nutrition_plan_meal_targets" ADD COLUMN "protein_g" integer;--> statement-breakpoint
ALTER TABLE "nutrition_plan_meal_targets" ADD COLUMN "carb_g" integer;--> statement-breakpoint
ALTER TABLE "nutrition_plan_meal_targets" ADD COLUMN "fat_g" integer;
