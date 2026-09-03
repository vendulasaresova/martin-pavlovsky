CREATE TABLE "training_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"assignment_id" uuid NOT NULL,
	"title" text DEFAULT 'Tréninkový plán' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "training_plans_assignment_id_unique" UNIQUE("assignment_id")
);
--> statement-breakpoint
ALTER TABLE "training_plans" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "training_plans" ADD CONSTRAINT "training_plans_assignment_id_client_service_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."client_service_assignments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "training_plans_select_provider" ON "training_plans" AS PERMISSIVE FOR SELECT TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "training_plans_select_client" ON "training_plans" AS PERMISSIVE FOR SELECT TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      ));--> statement-breakpoint
CREATE POLICY "training_plans_insert_provider" ON "training_plans" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "training_plans_update_provider" ON "training_plans" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )) WITH CHECK (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));