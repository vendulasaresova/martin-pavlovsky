ALTER TABLE "calendar_events" ADD COLUMN "deposit_amount_cents" integer;--> statement-breakpoint
ALTER TABLE "calendar_events" ADD COLUMN "cash_remainder_cents" integer;--> statement-breakpoint
ALTER TABLE "calendar_events" ADD COLUMN "refund_cents" integer;--> statement-breakpoint
ALTER TABLE "calendar_events" ADD COLUMN "refund_resolved_at" timestamp with time zone;
