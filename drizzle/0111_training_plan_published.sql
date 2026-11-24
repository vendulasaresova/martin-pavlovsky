-- Koncept / zveřejněno for tréninkové plány, same as 0110 for nutrition.
-- A new plán starts as a koncept (published_at null) the client can't see;
-- "Zveřejnit klientovi" in the admin editor shows it in Moje plány and tells
-- the client. Until then Moje plány shows the "připravuju" state.
--
-- The same table also holds each booked training's content (source_plan_id
-- set). That is never a koncept: the policy lets the client see it whenever
-- source_plan_id is set, and the app also writes it already published
-- (createBlankTraining, duplicateTrainingPlan), so it stays visible even if
-- source_plan_id later turns null because the plán it came from was deleted.
--
-- Every existing row counts as published (from its creation), so no client
-- loses anything they already have.
ALTER TABLE "training_plans" ADD COLUMN IF NOT EXISTS "published_at" timestamp with time zone;--> statement-breakpoint

UPDATE "training_plans" SET "published_at" = "created_at" WHERE "published_at" IS NULL;--> statement-breakpoint

DROP POLICY IF EXISTS "training_plans_select_client" ON "training_plans";--> statement-breakpoint

CREATE POLICY "training_plans_select_client" ON "training_plans" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((published_at is not null or source_plan_id is not null) and assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      ));
