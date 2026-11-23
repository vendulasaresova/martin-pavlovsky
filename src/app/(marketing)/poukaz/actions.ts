"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";

import { sendEmail } from "@/lib/email/send";
import {
  trainerVoucherOrderedEmail,
  trainerVoucherRedeemedEmail,
  voucherOrderedEmail,
  voucherRedeemedEmail,
} from "@/lib/email/templates";
import { getPublicGiftVoucher } from "@/lib/db/queries/gift-vouchers";

import { normalizeVoucherCode } from "@/lib/gift-vouchers";
import { buildOrderMessage, paymentQrDataUrl } from "@/lib/payment-qr";
import { createClient } from "@/lib/supabase/server";

// The code form on /poukaz: straight to the voucher's own page.
export async function lookupVoucher(formData: FormData) {
  const code = normalizeVoucherCode(String(formData.get("code") ?? ""));
  if (!code) redirect("/poukaz");
  redirect(`/poukaz/${encodeURIComponent(code)}`);
}

// Buying a voucher on the web: a printed one someone scanned (code), or a
// new one. buy_gift_voucher (0102 migration) prices it from the service and
// leaves it pending until Martin sees the transfer.
export async function buyGiftVoucher(input: {
  code: string | null;
  serviceTypeId: string;
  name: string;
  email: string;
  phone: string;
  dedication: string;
}) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("buy_gift_voucher", {
      p_code: input.code,
      p_service_type_id: input.serviceTypeId,
      p_name: input.name,
      p_email: input.email,
      p_phone: input.phone || null,
      p_dedication: input.dedication || null,
    })
    .single<{ out_code: string; out_serial: number; out_price_cents: number }>();

  if (error || !data) {
    return {
      ok: false as const,
      error: error?.message?.includes("not available")
        ? "Tenhle poukaz už si někdo koupil. Kdyby to byla chyba, napiš mi."
        : "Poukaz se nepodařilo objednat. Zkus to prosím znovu.",
    };
  }

  // Payment details to the buyer, a heads-up to Martin.
  const voucher = await getPublicGiftVoucher(data.out_code);
  const serviceName = voucher?.serviceName ?? "Dárkový poukaz";
  const buyer = { name: input.name.trim(), email: input.email.trim(), phone: input.phone.trim() || null };
  const paymentMessage = buildOrderMessage({
    email: buyer.email,
    subject: `${serviceName} ${data.out_code}`,
  });
  const qrDataUrl = await paymentQrDataUrl({ amountCents: data.out_price_cents, message: paymentMessage });
  after(async () => {
    await sendEmail(
      voucherOrderedEmail({
        to: buyer.email,
        code: data.out_code,
        serviceName,
        amountCents: data.out_price_cents,
        paymentMessage,
        qrPngBase64: qrDataUrl.replace(/^data:image\/png;base64,/, ""),
      })
    );
    await sendEmail(
      trainerVoucherOrderedEmail({
        code: data.out_code,
        serviceName,
        amountCents: data.out_price_cents,
        buyer,
        dedication: input.dedication.trim() || null,
        printed: !!input.code,
      })
    );
  });

  return { ok: true as const, code: data.out_code, amountCents: data.out_price_cents, qrDataUrl };
}

// Using a voucher: contact + slot, booked as already paid
// (redeem_gift_voucher, 0102 migration).
export async function redeemGiftVoucher(input: {
  code: string;
  name: string;
  email: string;
  phone: string;
  startsAtISO: string;
}) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("redeem_gift_voucher", {
      p_code: input.code,
      p_name: input.name,
      p_email: input.email,
      p_phone: input.phone || null,
      p_starts_at: input.startsAtISO,
    })
    .single<{ out_event_id: string; out_service_name: string }>();

  if (error || !data) {
    const message = error?.message ?? "";
    return {
      ok: false as const,
      error:
        message.includes("no longer available") || message.includes("outside availability")
          ? "Tento termín už bohužel není volný. Zkus prosím jiný."
          : message.includes("not redeemable")
            ? "Tenhle poukaz už uplatnit nejde. Kdyby to byla chyba, napiš mi."
            : message.includes("too soon for intake")
              ? "Úvodní konzultaci si můžeš rezervovat nejdřív za 2 dny, ať stihneš vyplnit vstupní anamnézu."
              : "Poukaz se nepodařilo uplatnit. Zkus to prosím znovu.",
    };
  }
  // Confirmation to the recipient, a heads-up to Martin. A plan's slot is
  // its úvodní konzultace.
  const voucher = await getPublicGiftVoucher(input.code);
  const isPlan = voucher?.durationMinutes == null;
  const slotLabel = isPlan ? "Úvodní konzultace" : data.out_service_name;
  const startsAt = new Date(input.startsAtISO);
  const client = { name: input.name.trim(), email: input.email.trim(), phone: input.phone.trim() || null };
  const code = voucher?.code ?? input.code;
  after(async () => {
    await sendEmail(
      voucherRedeemedEmail({
        to: client.email,
        code,
        serviceName: data.out_service_name,
        slotLabel,
        startsAt,
        intake: !!voucher?.serviceSlug?.startsWith("nutricni-plan"),
      })
    );
    await sendEmail(
      trainerVoucherRedeemedEmail({ code, serviceName: data.out_service_name, slotLabel, startsAt, client })
    );
  });

  return { ok: true as const, serviceName: data.out_service_name };
}
