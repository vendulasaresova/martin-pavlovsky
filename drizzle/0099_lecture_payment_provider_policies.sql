-- Drops the two RPCs this same migration briefly added (same session, never
-- committed) before landing on the simpler, consistent design below —
-- nothing in the app ever calls them.
DROP FUNCTION IF EXISTS public.create_lecture_payment(uuid);
--> statement-breakpoint
DROP FUNCTION IF EXISTS public.confirm_mock_lecture_payment(uuid);
--> statement-breakpoint

-- Lecture payments now use the same real bank-QR + admin-confirms flow as
-- every other service (PaymentSheet/RecordPaymentDialog), not the old mock
-- Stripe self-confirm — no payment gateway exists yet for any service, so
-- there's no reason lectures alone had a different (and, until now, broken)
-- "click to pretend-pay" path. No RPC needed: same as an assignment
-- payment, the client side only has to DISPLAY a QR (pure client-side
-- encode, no DB write — see payment-qr.ts), and the actual confirmation is
-- the provider manually recording what they saw land in their bank
-- (recordLecturePayment, mirroring recordManualPayment). The data model and
-- the client-side policies for this already existed since 0058
-- (payments.lecture_registration_id, lecture_registrations.paid_at,
-- payments_select/insert_client_lecture) — only the two PROVIDER-side
-- policies below were ever missing.
CREATE POLICY "payments_insert_provider_lecture" ON "payments" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (lecture_registration_id in (
        select id from lecture_registrations
        where lecture_id in (
          select id from lectures
          where provider_id in (select id from providers where auth_user_id = auth.uid())
        )
      ));
--> statement-breakpoint
CREATE POLICY "lecture_registrations_update_provider" ON "lecture_registrations" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (lecture_id in (
        select id from lectures
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )) WITH CHECK (lecture_id in (
        select id from lectures
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));
