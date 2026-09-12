ALTER TABLE "nutrition_plans" ADD COLUMN "pal" text;--> statement-breakpoint
ALTER TABLE "nutrition_plans" ADD COLUMN "deficit_surplus" integer DEFAULT 0 NOT NULL;
