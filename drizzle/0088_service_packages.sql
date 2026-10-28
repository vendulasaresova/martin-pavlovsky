CREATE TABLE "service_packages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"service_type_id" uuid NOT NULL,
	"units" integer NOT NULL,
	"price_cents" integer NOT NULL,
	"valid_months" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "service_packages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "service_packages" ADD CONSTRAINT "service_packages_service_type_id_service_types_id_fk" FOREIGN KEY ("service_type_id") REFERENCES "public"."service_types"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_packages" ADD CONSTRAINT "service_packages_service_type_id_units_unique" UNIQUE("service_type_id","units");--> statement-breakpoint
CREATE POLICY "service_packages_select_authenticated" ON "service_packages" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "service_packages_select_anon" ON "service_packages" AS PERMISSIVE FOR SELECT TO "anon" USING (true);--> statement-breakpoint
CREATE POLICY "service_packages_insert_provider" ON "service_packages" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (exists (select 1 from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "service_packages_update_provider" ON "service_packages" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (exists (select 1 from providers where auth_user_id = auth.uid())) WITH CHECK (exists (select 1 from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "service_packages_delete_provider" ON "service_packages" AS PERMISSIVE FOR DELETE TO "authenticated" USING (exists (select 1 from providers where auth_user_id = auth.uid()));--> statement-breakpoint
-- Seed the current PACKAGE_CATALOG (lib/packages.ts) as real, editable rows
-- — same numbers, just moved out of hardcoded TypeScript/SQL.
INSERT INTO "service_packages" (service_type_id, units, price_cents, valid_months)
SELECT id, 5, 332500, 2 FROM service_types WHERE slug = 'osobni-trenink'
UNION ALL SELECT id, 10, 630000, 4 FROM service_types WHERE slug = 'osobni-trenink'
UNION ALL SELECT id, 3, 140000, 3 FROM service_types WHERE slug = 'kontrolni-konzultace'
UNION ALL SELECT id, 5, 225000, 6 FROM service_types WHERE slug = 'kontrolni-konzultace'
UNION ALL SELECT id, 10, 425000, 12 FROM service_types WHERE slug = 'kontrolni-konzultace';
