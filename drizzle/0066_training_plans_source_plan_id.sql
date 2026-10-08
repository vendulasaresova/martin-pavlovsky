ALTER TABLE "training_plans" ADD COLUMN "source_plan_id" uuid;--> statement-breakpoint
ALTER TABLE "training_plans" ADD CONSTRAINT "training_plans_source_plan_id_training_plans_id_fk" FOREIGN KEY ("source_plan_id") REFERENCES "public"."training_plans"("id") ON DELETE set null ON UPDATE no action;
