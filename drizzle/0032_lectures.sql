CREATE TYPE "public"."lecture_type" AS ENUM('prednaska', 'workshop');--> statement-breakpoint
CREATE TABLE "lectures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider_id" uuid NOT NULL,
	"type" "lecture_type" NOT NULL,
	"title" text NOT NULL,
	"location" text NOT NULL,
	"description" text,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"price_cents" integer,
	"image_url" text,
	"is_published" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "lectures" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "lectures" ADD CONSTRAINT "lectures_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "lectures_select_provider" ON "lectures" AS PERMISSIVE FOR SELECT TO "authenticated" USING (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "lectures_select_published" ON "lectures" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING (is_published = true);--> statement-breakpoint
CREATE POLICY "lectures_insert_provider" ON "lectures" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "lectures_update_provider" ON "lectures" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (provider_id in (select id from providers where auth_user_id = auth.uid())) WITH CHECK (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "lectures_delete_provider" ON "lectures" AS PERMISSIVE FOR DELETE TO "authenticated" USING (provider_id in (select id from providers where auth_user_id = auth.uid()));