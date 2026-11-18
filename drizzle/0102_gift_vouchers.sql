-- Dárkové poukazy. A voucher is for one service (Masáž 60 min, Nutriční
-- plán…) and lives through:
--   inactive         printed in a batch (e.g. for a gym's counter), worth
--                    nothing until sold, so a taken one costs nothing
--   pending_payment  someone is buying it on the web (a printed code they
--                    scanned, or a brand new web voucher) and the transfer
--                    hasn't been confirmed yet
--   active           paid (Martin confirmed the transfer, or activated a
--                    voucher a gym sold for cash); valid 12 months from then
--   redeemed         the recipient used it (booked through /poukaz, or
--                    Martin marked it by hand)
--   cancelled
-- "Expired" is not stored: it is an active voucher past valid_until.
--
-- The public side never reads the table: anon goes through the SECURITY
-- DEFINER functions below, which only ever look a voucher up by its full
-- code (random, so a neighbouring code can't be guessed).

CREATE TYPE "public"."gift_voucher_status" AS ENUM('inactive', 'pending_payment', 'active', 'redeemed', 'cancelled');--> statement-breakpoint

CREATE SEQUENCE "public"."gift_voucher_serial_seq";--> statement-breakpoint

CREATE TABLE "gift_vouchers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider_id" uuid NOT NULL,
	"code" text NOT NULL,
	"serial" integer DEFAULT nextval('public.gift_voucher_serial_seq') NOT NULL,
	"service_type_id" uuid,
	"price_cents" integer,
	"status" "gift_voucher_status" DEFAULT 'inactive' NOT NULL,
	"source" text DEFAULT 'print' NOT NULL,
	"buyer_name" text,
	"buyer_email" text,
	"buyer_phone" text,
	"dedication" text,
	"requested_at" timestamp with time zone,
	"paid_at" timestamp with time zone,
	"valid_until" date,
	"redeemed_at" timestamp with time zone,
	"redeemed_client_id" uuid,
	"redeemed_event_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gift_vouchers_code_unique" UNIQUE("code"),
	CONSTRAINT "gift_vouchers_serial_unique" UNIQUE("serial"),
	CONSTRAINT "gift_vouchers_source_check" CHECK ("source" IN ('print', 'web', 'admin'))
);--> statement-breakpoint
ALTER SEQUENCE "public"."gift_voucher_serial_seq" OWNED BY "public"."gift_vouchers"."serial";--> statement-breakpoint
ALTER TABLE "gift_vouchers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "gift_vouchers" ADD CONSTRAINT "gift_vouchers_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gift_vouchers" ADD CONSTRAINT "gift_vouchers_service_type_id_service_types_id_fk" FOREIGN KEY ("service_type_id") REFERENCES "public"."service_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gift_vouchers" ADD CONSTRAINT "gift_vouchers_redeemed_client_id_clients_id_fk" FOREIGN KEY ("redeemed_client_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gift_vouchers" ADD CONSTRAINT "gift_vouchers_redeemed_event_id_calendar_events_id_fk" FOREIGN KEY ("redeemed_event_id") REFERENCES "public"."calendar_events"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint

CREATE POLICY "gift_vouchers_select_provider" ON "gift_vouchers" AS PERMISSIVE FOR SELECT TO "authenticated" USING (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "gift_vouchers_insert_provider" ON "gift_vouchers" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "gift_vouchers_update_provider" ON "gift_vouchers" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (provider_id in (select id from providers where auth_user_id = auth.uid())) WITH CHECK (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "gift_vouchers_delete_provider" ON "gift_vouchers" AS PERMISSIVE FOR DELETE TO "authenticated" USING (provider_id in (select id from providers where auth_user_id = auth.uid()));--> statement-breakpoint

-- MP-26-7KQ4: "MP", the year, four random characters. The alphabet leaves
-- out 0/O, 1/I/L so a code read off paper types correctly into a phone.
CREATE OR REPLACE FUNCTION public.generate_gift_voucher_code()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_code text;
  v_i int;
BEGIN
  LOOP
    v_code := 'MP-' || to_char(now() AT TIME ZONE 'Europe/Prague', 'YY') || '-';
    FOR v_i IN 1..4 LOOP
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.gift_vouchers WHERE code = v_code);
  END LOOP;
  RETURN v_code;
END;
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.generate_gift_voucher_code() FROM public;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.generate_gift_voucher_code() TO authenticated;--> statement-breakpoint

-- Whatever the visitor typed (lower case, spaces, missing dashes) → the
-- stored form, so "mp 26 7kq4" finds MP-26-7KQ4.
CREATE OR REPLACE FUNCTION public.gift_voucher_code_key(p_code text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT regexp_replace(upper(coalesce(p_code, '')), '[^A-Z0-9]', '', 'g');
$$;--> statement-breakpoint
CREATE INDEX "gift_vouchers_code_key_idx" ON "gift_vouchers" (public.gift_voucher_code_key("code"));--> statement-breakpoint

-- Public lookup for /poukaz/[kód]. Returns nothing for an unknown code.
-- Buyer details stay private; the dedication is shown (it's printed on the
-- voucher anyway).
CREATE OR REPLACE FUNCTION public.get_gift_voucher(p_code text)
RETURNS TABLE(
  out_code text,
  out_status text,
  out_service_type_id uuid,
  out_service_name text,
  out_service_slug text,
  out_duration_minutes int,
  out_price_cents int,
  out_valid_until date,
  out_dedication text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    v.code,
    CASE
      WHEN v.status = 'active' AND v.valid_until < (now() AT TIME ZONE 'Europe/Prague')::date THEN 'expired'
      ELSE v.status::text
    END,
    v.service_type_id,
    s.name,
    s.slug,
    s.duration_minutes,
    v.price_cents,
    v.valid_until,
    v.dedication
  FROM public.gift_vouchers v
  LEFT JOIN public.service_types s ON s.id = v.service_type_id
  WHERE public.gift_voucher_code_key(v.code) = public.gift_voucher_code_key(p_code);
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.get_gift_voucher(text) FROM public;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.get_gift_voucher(text) TO anon, authenticated;--> statement-breakpoint

-- Buying on the web. With p_code: a printed (inactive) voucher someone
-- scanned. Without: a brand new web voucher. Either way it ends up
-- pending_payment with the buyer's details and the service's current price;
-- Martin confirms the transfer in admin, which activates it. A voucher left
-- pending for over 3 days (an abandoned purchase) can be bought again, so a
-- stray click can't lock a printed voucher for good.
CREATE OR REPLACE FUNCTION public.buy_gift_voucher(
  p_code text,
  p_service_type_id uuid,
  p_name text,
  p_email text,
  p_phone text,
  p_dedication text
)
RETURNS TABLE(out_code text, out_serial int, out_price_cents int)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_provider_id uuid;
  v_price_cents int;
  v_id uuid;
  v_status public.gift_voucher_status;
  v_requested_at timestamptz;
BEGIN
  SELECT id INTO v_provider_id FROM public.providers ORDER BY created_at LIMIT 1;
  IF v_provider_id IS NULL THEN
    RAISE EXCEPTION 'no provider configured';
  END IF;

  IF p_name IS NULL OR btrim(p_name) = '' OR p_email IS NULL OR btrim(p_email) = '' THEN
    RAISE EXCEPTION 'name and email are required';
  END IF;

  -- Only services redeemable by booking a slot (isVoucherService in the app).
  SELECT price_cents INTO v_price_cents FROM public.service_types
  WHERE id = p_service_type_id
    AND price_cents > 0
    AND (duration_minutes IS NOT NULL OR slug LIKE 'nutricni-plan%' OR slug = 'trenink-plan');
  IF v_price_cents IS NULL THEN
    RAISE EXCEPTION 'service not found';
  END IF;

  IF p_code IS NOT NULL AND btrim(p_code) <> '' THEN
    SELECT id, status, requested_at INTO v_id, v_status, v_requested_at
    FROM public.gift_vouchers
    WHERE public.gift_voucher_code_key(code) = public.gift_voucher_code_key(p_code)
    FOR UPDATE;

    IF v_id IS NULL THEN
      RAISE EXCEPTION 'voucher not found';
    END IF;
    IF NOT (
      v_status = 'inactive'
      OR (v_status = 'pending_payment' AND v_requested_at < now() - interval '3 days')
    ) THEN
      RAISE EXCEPTION 'voucher not available';
    END IF;

    UPDATE public.gift_vouchers SET
      status = 'pending_payment',
      service_type_id = p_service_type_id,
      price_cents = v_price_cents,
      buyer_name = btrim(p_name),
      buyer_email = btrim(p_email),
      buyer_phone = nullif(btrim(coalesce(p_phone, '')), ''),
      dedication = nullif(btrim(coalesce(p_dedication, '')), ''),
      requested_at = now()
    WHERE id = v_id;
  ELSE
    INSERT INTO public.gift_vouchers (
      provider_id, code, service_type_id, price_cents, status, source,
      buyer_name, buyer_email, buyer_phone, dedication, requested_at
    )
    VALUES (
      v_provider_id, public.generate_gift_voucher_code(), p_service_type_id, v_price_cents,
      'pending_payment', 'web',
      btrim(p_name), btrim(p_email), nullif(btrim(coalesce(p_phone, '')), ''),
      nullif(btrim(coalesce(p_dedication, '')), ''), now()
    )
    RETURNING id INTO v_id;
  END IF;

  RETURN QUERY SELECT code, serial, price_cents FROM public.gift_vouchers WHERE id = v_id;
END;
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.buy_gift_voucher(text, uuid, text, text, text, text) FROM public;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.buy_gift_voucher(text, uuid, text, text, text, text) TO anon, authenticated;--> statement-breakpoint

-- Redeeming on /poukaz/[kód]: the recipient leaves their contact and picks
-- a slot, exactly like a web order (create_public_order), but everything is
-- already paid by the voucher. A service with its own duration (masáž,
-- trénink, konzultace) books that slot; a plan (no duration) books its
-- úvodní konzultace, the same as create_public_order's plan branch.
CREATE OR REPLACE FUNCTION public.redeem_gift_voucher(
  p_code text,
  p_name text,
  p_email text,
  p_phone text,
  p_starts_at timestamptz
)
RETURNS TABLE(out_event_id uuid, out_service_name text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_voucher_id uuid;
  v_code text;
  v_status public.gift_voucher_status;
  v_valid_until date;
  v_voucher_price int;
  v_provider_id uuid;
  v_service_type_id uuid;
  v_client_id uuid;
  v_slug text;
  v_name text;
  v_category public.service_category;
  v_duration_minutes int;
  v_slot_service_id uuid;
  v_slot_duration int;
  v_slot_category public.service_category;
  v_assignment_id uuid;
  v_slot_assignment_id uuid;
  v_event_id uuid;
  v_ends_at timestamptz;
  v_start_date date;
BEGIN
  SELECT id, code, status, valid_until, price_cents, provider_id, service_type_id
  INTO v_voucher_id, v_code, v_status, v_valid_until, v_voucher_price, v_provider_id, v_service_type_id
  FROM public.gift_vouchers
  WHERE public.gift_voucher_code_key(code) = public.gift_voucher_code_key(p_code)
  FOR UPDATE;

  IF v_voucher_id IS NULL THEN
    RAISE EXCEPTION 'voucher not found';
  END IF;
  IF v_status <> 'active' OR v_valid_until < (now() AT TIME ZONE 'Europe/Prague')::date THEN
    RAISE EXCEPTION 'voucher not redeemable';
  END IF;

  IF p_name IS NULL OR btrim(p_name) = '' OR p_email IS NULL OR btrim(p_email) = '' THEN
    RAISE EXCEPTION 'name and email are required';
  END IF;
  IF p_starts_at IS NULL OR p_starts_at <= now() THEN
    RAISE EXCEPTION 'invalid time range';
  END IF;

  SELECT slug, name, category, duration_minutes
  INTO v_slug, v_name, v_category, v_duration_minutes
  FROM public.service_types WHERE id = v_service_type_id;
  IF v_slug IS NULL THEN
    RAISE EXCEPTION 'service not found';
  END IF;

  IF v_duration_minutes IS NOT NULL THEN
    v_slot_service_id := v_service_type_id;
    v_slot_duration := v_duration_minutes;
    v_slot_category := v_category;
  ELSE
    SELECT id, duration_minutes INTO v_slot_service_id, v_slot_duration
    FROM public.service_types WHERE slug = 'kontrolni-konzultace';
    IF v_slot_service_id IS NULL THEN
      RAISE EXCEPTION 'konzultace service missing';
    END IF;
    v_slot_category := 'vyziva';
    -- The vstupní anamnéza comes before a nutrition plan's úvodní
    -- konzultace (INTAKE_LEAD_HOURS in the app).
    IF v_slug LIKE 'nutricni-plan%' AND p_starts_at < now() + interval '48 hours' THEN
      RAISE EXCEPTION 'too soon for intake';
    END IF;
  END IF;

  v_ends_at := p_starts_at + (v_slot_duration || ' minutes')::interval;
  v_start_date := (p_starts_at AT TIME ZONE 'Europe/Prague')::date;

  IF NOT EXISTS (
    SELECT 1 FROM public.availability_windows
    WHERE provider_id = v_provider_id
      AND v_start_date >= start_date
      AND (end_date IS NULL OR v_start_date <= end_date)
      AND (recurrence_unit = 'day' OR (v_start_date - start_date) % (7 * interval_weeks) = 0)
      AND start_time <= (p_starts_at AT TIME ZONE 'Europe/Prague')::time
      AND end_time >= (v_ends_at AT TIME ZONE 'Europe/Prague')::time
      AND v_slot_category = ANY(categories)
  ) THEN
    RAISE EXCEPTION 'slot outside availability';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.calendar_events
    WHERE provider_id = v_provider_id
      AND status <> 'cancelled'
      AND starts_at < v_ends_at
      AND ends_at > p_starts_at
      AND NOT (
        deposit_amount_cents IS NOT NULL AND paid_at IS NULL
        AND created_at < now() - interval '24 hours'
      )
  ) THEN
    RAISE EXCEPTION 'slot no longer available';
  END IF;

  -- Find-or-create the client by e-mail, same as create_public_order.
  SELECT id INTO v_client_id FROM public.clients WHERE email = btrim(p_email);
  IF v_client_id IS NULL THEN
    INSERT INTO public.clients (provider_id, name, email, phone)
    VALUES (v_provider_id, btrim(p_name), btrim(p_email), nullif(btrim(coalesce(p_phone, '')), ''))
    RETURNING id INTO v_client_id;
  END IF;

  -- The voucher's own assignment, already paid: its price is what the buyer
  -- paid for the voucher.
  INSERT INTO public.client_service_assignments (
    client_id, service_type_id, provider_id, units, price_cents, paid_at, status
  )
  VALUES (
    v_client_id, v_service_type_id, v_provider_id,
    CASE WHEN v_duration_minutes IS NOT NULL THEN 1 ELSE NULL END,
    v_voucher_price, now(), 'active'
  )
  RETURNING id INTO v_assignment_id;

  IF v_duration_minutes IS NULL THEN
    -- A plan's úvodní konzultace, included in the plan (no price of its own).
    INSERT INTO public.client_service_assignments (
      client_id, service_type_id, provider_id, units, paid_at, status, linked_order_id
    )
    VALUES (v_client_id, v_slot_service_id, v_provider_id, 1, now(), 'active', v_assignment_id)
    RETURNING id INTO v_slot_assignment_id;
  ELSE
    v_slot_assignment_id := v_assignment_id;
  END IF;

  INSERT INTO public.calendar_events (
    provider_id, client_id, service_type_id, assignment_id, starts_at, ends_at, status, notes,
    deposit_amount_cents
  )
  VALUES (
    v_provider_id, v_client_id, v_slot_service_id, v_slot_assignment_id, p_starts_at, v_ends_at,
    'booked', v_name || ' (dárkový poukaz ' || v_code || ')', NULL
  )
  RETURNING id INTO v_event_id;

  UPDATE public.gift_vouchers SET
    status = 'redeemed',
    redeemed_at = now(),
    redeemed_client_id = v_client_id,
    redeemed_event_id = v_event_id
  WHERE id = v_voucher_id;

  RETURN QUERY SELECT v_event_id, v_name;
END;
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.redeem_gift_voucher(text, text, text, text, timestamptz) FROM public;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.redeem_gift_voucher(text, text, text, text, timestamptz) TO anon, authenticated;
--> statement-breakpoint

-- Voucher money in the one payments ledger (Platby a objednávky): a paid
-- voucher gets a succeeded payments row of its own, written by the admin
-- actions that mark it paid (confirm a web purchase, activate a printed
-- one sold for cash, issue one). It has no assignment: the service is
-- only booked later, when the voucher is redeemed (already paid then).
ALTER TABLE "payments" ADD COLUMN "gift_voucher_id" uuid;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_gift_voucher_id_gift_vouchers_id_fk" FOREIGN KEY ("gift_voucher_id") REFERENCES "public"."gift_vouchers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "payments_select_provider_voucher" ON "payments" AS PERMISSIVE FOR SELECT TO "authenticated" USING (gift_voucher_id in (select id from gift_vouchers where provider_id in (select id from providers where auth_user_id = auth.uid())));--> statement-breakpoint
CREATE POLICY "payments_insert_provider_voucher" ON "payments" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (gift_voucher_id in (select id from gift_vouchers where provider_id in (select id from providers where auth_user_id = auth.uid())));--> statement-breakpoint
CREATE POLICY "payments_update_provider_voucher" ON "payments" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (gift_voucher_id in (select id from gift_vouchers where provider_id in (select id from providers where auth_user_id = auth.uid()))) WITH CHECK (gift_voucher_id in (select id from gift_vouchers where provider_id in (select id from providers where auth_user_id = auth.uid())));
