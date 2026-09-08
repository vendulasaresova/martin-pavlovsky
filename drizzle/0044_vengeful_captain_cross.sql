CREATE TYPE "public"."availability_recurrence_unit" AS ENUM('day', 'week');--> statement-breakpoint
ALTER TABLE "availability_windows" ADD COLUMN "start_date" date;--> statement-breakpoint
ALTER TABLE "availability_windows" ADD COLUMN "recurrence_unit" "availability_recurrence_unit" DEFAULT 'week' NOT NULL;--> statement-breakpoint
ALTER TABLE "availability_windows" ADD COLUMN "interval_weeks" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "availability_windows" ADD COLUMN "end_date" date;