-- Lets a client who already has a clients row (from a booking/order, or
-- one the admin typed in by hand) set up their own client-zone access
-- instead of waiting for the admin to click "Pozvat" — see
-- requestClientAccess (zalozit-pristup/actions.ts). Deliberately does NOT
-- let anyone with no existing row create one: the public form always
-- replies the same way whether or not a match was found, so it can't be
-- used to probe which e-mails are clients, and nobody can conjure a brand
-- new client out of nothing this way.
ALTER TABLE "clients" ADD COLUMN "self_requested_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "clients" ADD COLUMN "self_claim_acknowledged_at" timestamp with time zone;
