-- Koncept / zveřejněno for nutrition plans. Until now a plan was visible to
-- the client from the moment Martin created it, usually still half empty.
-- A new plan now starts as a koncept (published_at null) and the client sees
-- it only after "Zveřejnit klientovi" in the admin editor; until then the
-- Výživa tab shows a "připravuju" page instead.
--
-- Existing plans count as published (from their creation), so no client
-- loses a plan they already have.
ALTER TABLE "nutrition_plans" ADD COLUMN IF NOT EXISTS "published_at" timestamp with time zone;--> statement-breakpoint

UPDATE "nutrition_plans" SET "published_at" = "created_at" WHERE "published_at" IS NULL;--> statement-breakpoint

-- The client sees only published plans. The child tables (meal targets,
-- food items, history) stay as they are: they're only ever reached through
-- a plan the client can already see.
DROP POLICY IF EXISTS "nutrition_plans_select_client" ON "nutrition_plans";--> statement-breakpoint

CREATE POLICY "nutrition_plans_select_client" ON "nutrition_plans" AS PERMISSIVE FOR SELECT TO "authenticated" USING (published_at is not null and assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      ));
