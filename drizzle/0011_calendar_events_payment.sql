ALTER TABLE "calendar_events" ADD COLUMN "price_paid_cents" integer;--> statement-breakpoint
ALTER TABLE "calendar_events" ADD COLUMN "is_paid" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE POLICY "events_delete_provider" ON "calendar_events" AS PERMISSIVE FOR DELETE TO "authenticated" USING (provider_id in (select id from providers where auth_user_id = auth.uid()));