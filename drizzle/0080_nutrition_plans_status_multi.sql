CREATE TYPE "public"."nutrition_plan_status" AS ENUM('active', 'archived');--> statement-breakpoint
ALTER TABLE "nutrition_plans" DROP CONSTRAINT "nutrition_plans_assignment_id_unique";--> statement-breakpoint
ALTER TABLE "nutrition_plans" ADD COLUMN "status" "nutrition_plan_status" NOT NULL DEFAULT 'active';
