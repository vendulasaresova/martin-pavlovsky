-- A voucher for a plan (Nutriční plán, Tréninkový plán) includes its
-- úvodní konzultace, so it now costs plan + konzultace, the same as a web
-- order (create_public_order). 0102 priced it at the plan alone.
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

  -- Only services redeemable by booking a slot (isVoucherService in the
  -- app). A plan (no duration) also covers its úvodní konzultace, priced
  -- the way a web order prices it (create_public_order: plan + konzultace),
  -- so the voucher costs the same as ordering it directly.
  SELECT price_cents + CASE
      WHEN duration_minutes IS NULL
        THEN coalesce((SELECT k.price_cents FROM public.service_types k WHERE k.slug = 'kontrolni-konzultace'), 0)
      ELSE 0
    END
  INTO v_price_cents
  FROM public.service_types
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
