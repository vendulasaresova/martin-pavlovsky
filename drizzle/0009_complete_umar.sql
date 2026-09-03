CREATE TABLE "availability_windows" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider_id" uuid NOT NULL,
	"weekday" integer NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "availability_windows" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "availability_windows" ADD CONSTRAINT "availability_windows_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "availability_select_provider" ON "availability_windows" AS PERMISSIVE FOR SELECT TO "authenticated" USING (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "availability_insert_provider" ON "availability_windows" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "availability_delete_provider" ON "availability_windows" AS PERMISSIVE FOR DELETE TO "authenticated" USING (provider_id in (select id from providers where auth_user_id = auth.uid()));