CREATE TABLE "lecture_registrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lecture_id" uuid NOT NULL,
	"client_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lecture_registrations_lecture_id_client_id_unique" UNIQUE("lecture_id","client_id")
);
--> statement-breakpoint
ALTER TABLE "lecture_registrations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "lecture_registrations" ADD CONSTRAINT "lecture_registrations_lecture_id_lectures_id_fk" FOREIGN KEY ("lecture_id") REFERENCES "public"."lectures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lecture_registrations" ADD CONSTRAINT "lecture_registrations_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "lecture_registrations_select_provider" ON "lecture_registrations" AS PERMISSIVE FOR SELECT TO "authenticated" USING (lecture_id in (
        select id from lectures
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "lecture_registrations_select_client" ON "lecture_registrations" AS PERMISSIVE FOR SELECT TO "authenticated" USING (client_id = current_client_id());