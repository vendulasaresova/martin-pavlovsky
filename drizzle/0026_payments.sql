CREATE TYPE "public"."payment_status" AS ENUM('pending', 'succeeded', 'failed', 'canceled');--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"assignment_id" uuid NOT NULL,
	"amount_cents" integer NOT NULL,
	"currency" text DEFAULT 'CZK' NOT NULL,
	"status" "payment_status" DEFAULT 'pending' NOT NULL,
	"stripe_checkout_session_id" text,
	"stripe_payment_intent_id" text,
	"is_mock" boolean DEFAULT true NOT NULL,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "payments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_assignment_id_client_service_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."client_service_assignments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "payments_select_provider" ON "payments" AS PERMISSIVE FOR SELECT TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "payments_select_client" ON "payments" AS PERMISSIVE FOR SELECT TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      ));--> statement-breakpoint
CREATE POLICY "payments_insert_provider" ON "payments" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "payments_update_provider" ON "payments" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )) WITH CHECK (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "payments_delete_provider" ON "payments" AS PERMISSIVE FOR DELETE TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "payments_insert_client" ON "payments" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      ));
--> statement-breakpoint

-- Client-triggered checkout start — mirrors create_client_booking() (0022):
-- client can request, but the row it creates is inert (status 'pending')
-- until confirm_mock_payment() below actually settles it. Snapshots the
-- price off the assignment itself (never trusts a client-supplied amount).
-- Once a real Stripe account exists, this is where the real Checkout
-- Session gets created — stripe_checkout_session_id/stripe_payment_intent_id
-- would hold Stripe's real ids instead of the mock_cs_ placeholder, and
-- is_mock would be set to false.
CREATE OR REPLACE FUNCTION public.create_client_payment(
  p_assignment_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_client_id uuid;
  v_price_cents integer;
  v_currency text;
  v_payment_id uuid;
BEGIN
  v_client_id := public.current_client_id();
  IF v_client_id IS NULL THEN
    RAISE EXCEPTION 'not a client';
  END IF;

  SELECT price_cents, currency INTO v_price_cents, v_currency
  FROM public.client_service_assignments
  WHERE id = p_assignment_id AND client_id = v_client_id;

  IF v_price_cents IS NULL THEN
    RAISE EXCEPTION 'assignment not found or has no price';
  END IF;

  INSERT INTO public.payments (
    assignment_id, amount_cents, currency, status, stripe_checkout_session_id, is_mock
  )
  VALUES (
    p_assignment_id, v_price_cents, v_currency, 'pending', 'mock_cs_' || gen_random_uuid(), true
  )
  RETURNING id INTO v_payment_id;

  RETURN v_payment_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_client_payment(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.create_client_payment(uuid) TO authenticated;

-- Simulates what a real Stripe webhook would do after a successful payment
-- — settles the payment row AND flips client_service_assignments.paid_at,
-- the same column the admin's manual "Označit jako zaplacené" toggle sets
-- (see toggleAssignmentPaid in src/app/admin/clients/actions.ts), so the
-- Výživa/Trénink client-zone nav gating keeps working unchanged regardless
-- of which path paid it. Once a real Stripe account exists, this function
-- is what app/api/stripe/webhook/route.ts calls after verifying the
-- webhook signature, instead of the client calling it directly.
CREATE OR REPLACE FUNCTION public.confirm_mock_payment(
  p_payment_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_client_id uuid;
  v_assignment_id uuid;
BEGIN
  v_client_id := public.current_client_id();
  IF v_client_id IS NULL THEN
    RAISE EXCEPTION 'not a client';
  END IF;

  SELECT p.assignment_id INTO v_assignment_id
  FROM public.payments p
  JOIN public.client_service_assignments a ON a.id = p.assignment_id
  WHERE p.id = p_payment_id AND a.client_id = v_client_id AND p.status = 'pending';

  IF v_assignment_id IS NULL THEN
    RAISE EXCEPTION 'payment not found or not pending';
  END IF;

  UPDATE public.payments
  SET status = 'succeeded', paid_at = now()
  WHERE id = p_payment_id;

  UPDATE public.client_service_assignments
  SET paid_at = now()
  WHERE id = v_assignment_id;
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_mock_payment(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.confirm_mock_payment(uuid) TO authenticated;