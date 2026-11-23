import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { todayDateString } from "@/lib/date";
import {
  effectiveVoucherStatus,
  isVoucherService,
  voucherPriceCents,
  type GiftVoucherStatus,
} from "@/lib/gift-vouchers";

export type VoucherService = {
  id: string;
  name: string;
  slug: string;
  category: "trenink" | "vyziva" | "regenerace" | "kineziotejping";
  priceCents: number;
  durationMinutes: number | null;
  // What the voucher costs (voucherPriceCents): a plan includes its úvodní
  // konzultace.
  voucherPriceCents: number;
};

// What a voucher can be bought for (isVoucherService), cheapest first
// within Masáž / Trénink / Výživa. service_types is readable anonymously.
export async function getVoucherServices(): Promise<VoucherService[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("service_types")
    .select("id, name, slug, category, priceCents:price_cents, durationMinutes:duration_minutes")
    .order("price_cents")
    .returns<Omit<VoucherService, "voucherPriceCents">[]>();
  if (error) throw error;
  const rows = data ?? [];
  const konzultace = rows.find((s) => s.slug === "kontrolni-konzultace")?.priceCents ?? 0;
  const order = { regenerace: 0, kineziotejping: 1, trenink: 2, vyziva: 3 } as const;
  return rows
    .filter(isVoucherService)
    .map((s) => ({ ...s, voucherPriceCents: voucherPriceCents(s, konzultace) }))
    .sort((a, b) => order[a.category] - order[b.category] || a.priceCents - b.priceCents);
}

export type AdminGiftVoucher = {
  id: string;
  code: string;
  serial: number;
  status: GiftVoucherStatus;
  source: "print" | "web" | "admin";
  serviceTypeId: string | null;
  serviceName: string | null;
  serviceSlug: string | null;
  priceCents: number | null;
  buyerName: string | null;
  buyerEmail: string | null;
  buyerPhone: string | null;
  dedication: string | null;
  requestedAt: string | null;
  paidAt: string | null;
  validUntil: string | null;
  redeemedAt: string | null;
  redeemedClientId: string | null;
  redeemedClientName: string | null;
  createdAt: string;
};

type Row = Omit<AdminGiftVoucher, "status" | "serviceName" | "serviceSlug" | "redeemedClientName"> & {
  status: Exclude<GiftVoucherStatus, "expired">;
  service: { name: string; slug: string } | null;
  redeemedClient: { name: string } | null;
};

const SELECT = `id, code, serial, status, source, serviceTypeId:service_type_id, priceCents:price_cents,
  buyerName:buyer_name, buyerEmail:buyer_email, buyerPhone:buyer_phone, dedication,
  requestedAt:requested_at, paidAt:paid_at, validUntil:valid_until, redeemedAt:redeemed_at,
  redeemedClientId:redeemed_client_id, createdAt:created_at,
  service:service_types(name, slug), redeemedClient:clients!gift_vouchers_redeemed_client_id_clients_id_fk(name)`;

function toVoucher(row: Row, today: string): AdminGiftVoucher {
  const { service, redeemedClient, ...rest } = row;
  return {
    ...rest,
    status: effectiveVoucherStatus(row.status, row.validUntil, today),
    serviceName: service?.name ?? null,
    serviceSlug: service?.slug ?? null,
    redeemedClientName: redeemedClient?.name ?? null,
  };
}

// Every voucher of this provider, newest serial first (RLS scopes it too).
export async function getGiftVouchersForProvider(providerId: string): Promise<AdminGiftVoucher[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gift_vouchers")
    .select(SELECT)
    .eq("provider_id", providerId)
    .order("serial", { ascending: false })
    .returns<Row[]>();
  if (error) throw error;
  const today = todayDateString();
  return (data ?? []).map((row) => toVoucher(row, today));
}

// The vouchers picked for printing (/tisk/poukazy?ids=…), in serial order.
export async function getGiftVouchersByIds(providerId: string, ids: string[]): Promise<AdminGiftVoucher[]> {
  if (ids.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gift_vouchers")
    .select(SELECT)
    .eq("provider_id", providerId)
    .in("id", ids)
    .order("serial")
    .returns<Row[]>();
  if (error) throw error;
  const today = todayDateString();
  return (data ?? []).map((row) => toVoucher(row, today));
}

// Web purchases waiting for Martin to see the transfer (attention feed).
export type PendingVoucherPayment = {
  id: string;
  code: string;
  buyerName: string | null;
  serviceName: string | null;
  priceCents: number | null;
};

export async function getPendingVoucherPayments(providerId: string): Promise<PendingVoucherPayment[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gift_vouchers")
    .select("id, code, buyerName:buyer_name, priceCents:price_cents, service:service_types(name)")
    .eq("provider_id", providerId)
    .eq("status", "pending_payment")
    .order("requested_at")
    .returns<(Omit<PendingVoucherPayment, "serviceName"> & { service: { name: string } | null })[]>();
  if (error) throw error;
  return (data ?? []).map(({ service, ...rest }) => ({ ...rest, serviceName: service?.name ?? null }));
}

export type PublicGiftVoucher = {
  code: string;
  status: GiftVoucherStatus;
  serviceTypeId: string | null;
  serviceName: string | null;
  serviceSlug: string | null;
  durationMinutes: number | null;
  priceCents: number | null;
  validUntil: string | null;
  dedication: string | null;
};

// Public lookup by code (get_gift_voucher, SECURITY DEFINER), null when
// no voucher has this code.
export async function getPublicGiftVoucher(code: string): Promise<PublicGiftVoucher | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_gift_voucher", { p_code: code }).maybeSingle<{
    out_code: string;
    out_status: GiftVoucherStatus;
    out_service_type_id: string | null;
    out_service_name: string | null;
    out_service_slug: string | null;
    out_duration_minutes: number | null;
    out_price_cents: number | null;
    out_valid_until: string | null;
    out_dedication: string | null;
  }>();
  if (error) throw error;
  if (!data) return null;
  return {
    code: data.out_code,
    status: data.out_status,
    serviceTypeId: data.out_service_type_id,
    serviceName: data.out_service_name,
    serviceSlug: data.out_service_slug,
    durationMinutes: data.out_duration_minutes,
    priceCents: data.out_price_cents,
    validUntil: data.out_valid_until,
    dedication: data.out_dedication,
  };
}

// When a redeemed voucher's session is, for its public page: the recipient
// scans the QR again to check the time. Only the time leaves the database
// (the booking itself is behind RLS, hence the service-role client).
export async function getRedeemedVoucherBooking(code: string): Promise<{ startsAt: Date; endsAt: Date; upcoming: boolean } | null> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("gift_vouchers")
    .select("event:calendar_events!gift_vouchers_redeemed_event_id_calendar_events_id_fk(starts_at, ends_at)")
    .eq("code", code)
    .eq("status", "redeemed")
    .maybeSingle<{ event: { starts_at: string; ends_at: string } | null }>();
  if (!data?.event) return null;
  const endsAt = new Date(data.event.ends_at);
  return { startsAt: new Date(data.event.starts_at), endsAt, upcoming: endsAt.getTime() > Date.now() };
}
