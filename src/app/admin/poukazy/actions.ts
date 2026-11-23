"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";

import { getProviderContext } from "@/lib/auth/get-current-provider";
import { sendEmail } from "@/lib/email/send";
import { voucherActiveEmail } from "@/lib/email/templates";
import {
  isVoucherCode,
  isVoucherService,
  normalizeVoucherCode,
  voucherPriceCents,
  voucherValidUntil,
} from "@/lib/gift-vouchers";

const PATH = "/admin/poukazy";

function fail(message: string): never {
  redirect(`${PATH}?error=${encodeURIComponent(message)}`);
}

type Supabase = Awaited<ReturnType<typeof getProviderContext>>["supabase"];

// What a voucher for this service costs (voucherPriceCents: a plan includes
// its úvodní konzultace), or null for a service a voucher can't be for.
async function servicePrice(supabase: Supabase, serviceTypeId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(serviceTypeId)) return null;
  const { data } = await supabase
    .from("service_types")
    .select("id, slug, priceCents:price_cents, durationMinutes:duration_minutes")
    .or(`id.eq.${serviceTypeId},slug.eq.kontrolni-konzultace`)
    .returns<{ id: string; slug: string; priceCents: number; durationMinutes: number | null }[]>();
  const service = data?.find((s) => s.id === serviceTypeId);
  if (!service || !isVoucherService(service)) return null;
  const konzultace = data?.find((s) => s.slug === "kontrolni-konzultace")?.priceCents ?? 0;
  return voucherPriceCents(service, konzultace);
}

// A voucher just got paid: its money goes into the payments ledger
// (Platby a objednávky), and the buyer, if we have their e-mail, gets the
// "poukaz platí" e-mail with the print link.
async function settleVoucher(supabase: Supabase, voucherId: string, amountCents: number) {
  await supabase.from("payments").insert({
    gift_voucher_id: voucherId,
    amount_cents: amountCents,
    status: "succeeded",
    is_mock: false,
    paid_at: new Date().toISOString(),
  });

  const { data: v } = await supabase
    .from("gift_vouchers")
    .select("code, buyerEmail:buyer_email, validUntil:valid_until, service:service_types(name)")
    .eq("id", voucherId)
    .maybeSingle<{ code: string; buyerEmail: string | null; validUntil: string | null; service: { name: string } | null }>();
  if (v?.buyerEmail && v.validUntil) {
    const email = voucherActiveEmail({
      to: v.buyerEmail,
      code: v.code,
      serviceName: v.service?.name ?? "Dárkový poukaz",
      validUntil: v.validUntil,
    });
    after(() => sendEmail(email));
  }
}

async function newCode(supabase: Supabase) {
  const { data, error } = await supabase.rpc("generate_gift_voucher_code");
  if (error || typeof data !== "string") fail("Nepodařilo se vygenerovat kód poukazu.");
  return data;
}

// A batch to print and hand out (e.g. at a gym's counter). Inactive until
// sold, so a voucher taken without paying is worth nothing. Opens straight
// on the print page.
export async function createVoucherBatch(formData: FormData) {
  const { supabase, provider } = await getProviderContext();
  const count = Number(formData.get("count"));
  if (!Number.isInteger(count) || count < 1 || count > 100) fail("Počet poukazů musí být 1 až 100.");

  const rows = [];
  for (let i = 0; i < count; i++) {
    rows.push({ provider_id: provider.id, code: await newCode(supabase), source: "print" });
  }
  const { data, error } = await supabase.from("gift_vouchers").insert(rows).select("id");
  if (error || !data) fail("Poukazy se nepodařilo vytvořit.");

  revalidatePath(PATH);
  redirect(`/tisk/poukazy?ids=${data.map((r) => r.id).join(",")}`);
}

// Codes from vouchers printed outside the app (the A4 sheets with a
// tear-off strip): registered as unsold, so the QR on them works. Whoever
// scans an unsold one buys it on /poukaz/[kód]; once it's paid, the next
// scan shows the recipient what they got. Codes already here are skipped.
export async function addPrintedVoucherCodes(formData: FormData) {
  const { supabase, provider } = await getProviderContext();
  const codes = [
    ...new Set(
      String(formData.get("codes") ?? "")
        .split(/[\s,;]+/)
        .filter(Boolean)
        .map(normalizeVoucherCode)
    ),
  ];
  if (codes.length === 0) fail("Zadej aspoň jeden kód.");
  if (codes.length > 500) fail("Najednou jde zadat nejvýš 500 kódů.");
  const invalid = codes.filter((c) => !isVoucherCode(c));
  if (invalid.length) fail(`Tyhle kódy nemají tvar MP-26-XXXXX: ${invalid.join(", ")}`);

  const { data: existing, error: lookupError } = await supabase
    .from("gift_vouchers")
    .select("code")
    .in("code", codes)
    .returns<{ code: string }[]>();
  if (lookupError) fail("Kódy se nepodařilo ověřit.");
  const known = new Set(existing?.map((r) => r.code));
  const fresh = codes.filter((c) => !known.has(c));
  if (fresh.length === 0) fail("Všechny zadané kódy už v aplikaci jsou.");

  const { error } = await supabase
    .from("gift_vouchers")
    .insert(fresh.map((code) => ({ provider_id: provider.id, code, source: "print" })));
  if (error) fail("Kódy se nepodařilo uložit.");
  revalidatePath(PATH);
}

// Martin sells a voucher himself (in person, by phone): it is paid, so it
// is active right away and ready to print or send as a PDF.
export async function issueVoucher(formData: FormData) {
  const { supabase, provider } = await getProviderContext();
  const serviceTypeId = String(formData.get("serviceTypeId") ?? "");
  const buyerName = String(formData.get("buyerName") ?? "").trim() || null;
  const buyerEmail = String(formData.get("buyerEmail") ?? "").trim() || null;
  const dedication = String(formData.get("dedication") ?? "").trim() || null;

  const price = serviceTypeId ? await servicePrice(supabase, serviceTypeId) : null;
  if (price === null) fail("Vyber službu, na kterou poukaz zní.");

  const { data: issued, error } = await supabase.from("gift_vouchers").insert({
    provider_id: provider.id,
    code: await newCode(supabase),
    source: "admin",
    status: "active",
    service_type_id: serviceTypeId,
    price_cents: price,
    buyer_name: buyerName,
    buyer_email: buyerEmail,
    dedication,
    paid_at: new Date().toISOString(),
    valid_until: voucherValidUntil(),
  }).select("id").single<{ id: string }>();
  if (error || !issued) fail("Poukaz se nepodařilo vystavit.");
  await settleVoucher(supabase, issued.id, price);
  revalidatePath(PATH);
  revalidatePath("/admin/payments");
}

// A printed voucher sold for cash (e.g. at the gym): Martin picks what it
// was sold for and activates it.
export async function activateVoucher(voucherId: string, formData: FormData) {
  const { supabase } = await getProviderContext();
  const serviceTypeId = String(formData.get("serviceTypeId") ?? "");
  const buyerName = String(formData.get("buyerName") ?? "").trim() || null;
  const price = serviceTypeId ? await servicePrice(supabase, serviceTypeId) : null;
  if (price === null) fail("Vyber službu, na kterou poukaz zní.");

  const { data: activated, error } = await supabase
    .from("gift_vouchers")
    .update({
      status: "active",
      service_type_id: serviceTypeId,
      price_cents: price,
      buyer_name: buyerName,
      paid_at: new Date().toISOString(),
      valid_until: voucherValidUntil(),
    })
    .eq("id", voucherId)
    .in("status", ["inactive", "pending_payment"])
    .select("id");
  if (error) fail("Poukaz se nepodařilo aktivovat.");
  if (activated?.length) await settleVoucher(supabase, voucherId, price);
  revalidatePath(PATH);
  revalidatePath("/admin/payments");
}

// The transfer for a web purchase arrived.
export async function confirmVoucherPayment(voucherId: string) {
  const { supabase } = await getProviderContext();
  const { data: confirmed, error } = await supabase
    .from("gift_vouchers")
    .update({ status: "active", paid_at: new Date().toISOString(), valid_until: voucherValidUntil() })
    .eq("id", voucherId)
    .eq("status", "pending_payment")
    .select("price_cents")
    .returns<{ price_cents: number | null }[]>();
  if (error) fail("Platbu se nepodařilo potvrdit.");
  const paid = confirmed?.[0]?.price_cents;
  if (paid) await settleVoucher(supabase, voucherId, paid);
  revalidatePath("/admin/payments");
  revalidatePath(PATH);
  revalidatePath("/admin", "layout");
}

// Used outside the website (the recipient called and Martin booked them).
export async function markVoucherRedeemed(voucherId: string) {
  const { supabase } = await getProviderContext();
  const { error } = await supabase
    .from("gift_vouchers")
    .update({ status: "redeemed", redeemed_at: new Date().toISOString() })
    .eq("id", voucherId)
    .eq("status", "active");
  if (error) fail("Poukaz se nepodařilo označit jako uplatněný.");
  revalidatePath(PATH);
}

// Cancels a voucher (a lost printed one, a purchase that never got paid,
// a refund). Its code then stops working on /poukaz.
export async function cancelVoucher(voucherId: string) {
  const { supabase } = await getProviderContext();
  const { error } = await supabase
    .from("gift_vouchers")
    .update({ status: "cancelled" })
    .eq("id", voucherId)
    .in("status", ["inactive", "pending_payment", "active"]);
  if (error) fail("Poukaz se nepodařilo zrušit.");
  revalidatePath(PATH);
  revalidatePath("/admin", "layout");
}
