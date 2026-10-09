-- Dárkové poukazy — a lead-gen request from the public /poukazky page, not
-- an automated purchase: no Stripe account exists yet (see payments.is_mock
-- comment), so this just records what a visitor wants and Martin arranges
-- payment and hands over the voucher by hand, then marks the row fulfilled.
CREATE TYPE "public"."voucher_option_type" AS ENUM('service', 'amount');--> statement-breakpoint
CREATE TYPE "public"."voucher_request_status" AS ENUM('new', 'fulfilled', 'canceled');--> statement-breakpoint
CREATE TABLE "gift_voucher_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider_id" uuid NOT NULL,
	"buyer_name" text NOT NULL,
	"buyer_email" text NOT NULL,
	"buyer_phone" text,
	"recipient_name" text,
	"option_type" "voucher_option_type" NOT NULL,
	"service_id" text,
	"amount_cents" integer,
	"note" text,
	"status" "voucher_request_status" DEFAULT 'new' NOT NULL,
	"voucher_code" text,
	"admin_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"fulfilled_at" timestamp with time zone,
	-- service_id names one of SERVICES_CONTENT's ids (src/lib/services-content.ts),
	-- not service_types.id — the public picker offers the 3 marketing
	-- services, not the granular DB catalog (which also spells the massage
	-- one "regenerace", a different namespace).
	CONSTRAINT "gift_voucher_requests_service_id_check" CHECK ("service_id" IS NULL OR "service_id" IN ('vyziva', 'trenink', 'masaz')),
	CONSTRAINT "gift_voucher_requests_amount_cents_check" CHECK ("amount_cents" IS NULL OR "amount_cents" > 0),
	CONSTRAINT "gift_voucher_requests_option_shape_check" CHECK (
		("option_type" = 'service' AND "service_id" IS NOT NULL AND "amount_cents" IS NULL)
		OR ("option_type" = 'amount' AND "amount_cents" IS NOT NULL AND "service_id" IS NULL)
	)
);
--> statement-breakpoint
ALTER TABLE "gift_voucher_requests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "gift_voucher_requests" ADD CONSTRAINT "gift_voucher_requests_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- No insert/delete policy for anon or authenticated — inserts only through
-- create_gift_voucher_request() (SECURITY DEFINER) below, same "client can
-- request, only the trusted function executes" split as create_public_booking().
CREATE POLICY "gift_voucher_requests_select_provider" ON "gift_voucher_requests" AS PERMISSIVE FOR SELECT TO "authenticated" USING (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "gift_voucher_requests_update_provider" ON "gift_voucher_requests" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (provider_id in (select id from providers where auth_user_id = auth.uid())) WITH CHECK (provider_id in (select id from providers where auth_user_id = auth.uid()));
--> statement-breakpoint

-- Public — no session required, same shape as create_public_booking()
-- (0049 migration): visitor requests, this validates and inserts server-side,
-- never trusting a client-supplied price for the 'service' option.
CREATE OR REPLACE FUNCTION public.create_gift_voucher_request(
  p_buyer_name text,
  p_buyer_email text,
  p_buyer_phone text,
  p_recipient_name text,
  p_option_type voucher_option_type,
  p_service_id text,
  p_amount_cents integer,
  p_note text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_provider_id uuid;
  v_request_id uuid;
BEGIN
  SELECT id INTO v_provider_id FROM public.providers ORDER BY created_at LIMIT 1;
  IF v_provider_id IS NULL THEN
    RAISE EXCEPTION 'no provider configured';
  END IF;

  IF p_buyer_name IS NULL OR btrim(p_buyer_name) = ''
     OR p_buyer_email IS NULL OR btrim(p_buyer_email) = '' THEN
    RAISE EXCEPTION 'buyer name and email are required';
  END IF;

  IF p_option_type = 'service' THEN
    IF p_service_id IS NULL OR p_service_id NOT IN ('vyziva', 'trenink', 'masaz') THEN
      RAISE EXCEPTION 'invalid service_id';
    END IF;
  ELSIF p_option_type = 'amount' THEN
    IF p_amount_cents IS NULL OR p_amount_cents <= 0 THEN
      RAISE EXCEPTION 'invalid amount';
    END IF;
  ELSE
    RAISE EXCEPTION 'invalid option_type';
  END IF;

  INSERT INTO public.gift_voucher_requests (
    provider_id, buyer_name, buyer_email, buyer_phone, recipient_name,
    option_type, service_id, amount_cents, note
  )
  VALUES (
    v_provider_id,
    btrim(p_buyer_name),
    btrim(p_buyer_email),
    nullif(btrim(p_buyer_phone), ''),
    nullif(btrim(p_recipient_name), ''),
    p_option_type,
    CASE WHEN p_option_type = 'service' THEN p_service_id ELSE NULL END,
    CASE WHEN p_option_type = 'amount' THEN p_amount_cents ELSE NULL END,
    nullif(btrim(p_note), '')
  )
  RETURNING id INTO v_request_id;

  RETURN v_request_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_gift_voucher_request(text, text, text, text, voucher_option_type, text, integer, text) FROM public;
GRANT EXECUTE ON FUNCTION public.create_gift_voucher_request(text, text, text, text, voucher_option_type, text, integer, text) TO anon, authenticated;
