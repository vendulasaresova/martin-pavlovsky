import { createClient } from "@/lib/supabase/server";

export type VoucherOptionType = "service" | "amount";
export type VoucherRequestStatus = "new" | "fulfilled" | "canceled";

export type VoucherRequest = {
  id: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string | null;
  recipientName: string | null;
  optionType: VoucherOptionType;
  // One of SERVICES_CONTENT's ids ("vyziva" | "trenink" | "masaz") when
  // optionType is "service" — see the schema.ts comment on gift_voucher_requests
  // for why this isn't an FK to service_types.
  serviceId: string | null;
  amountCents: number | null;
  note: string | null;
  status: VoucherRequestStatus;
  voucherCode: string | null;
  adminNote: string | null;
  createdAt: string;
  fulfilledAt: string | null;
};

const VOUCHER_REQUEST_COLUMNS = `id, buyerName:buyer_name, buyerEmail:buyer_email,
  buyerPhone:buyer_phone, recipientName:recipient_name, optionType:option_type,
  serviceId:service_id, amountCents:amount_cents, note, status,
  voucherCode:voucher_code, adminNote:admin_note, createdAt:created_at,
  fulfilledAt:fulfilled_at`;

export const VOUCHER_STATUS_LABEL: Record<VoucherRequestStatus, string> = {
  new: "Nová",
  fulfilled: "Vyřízeno",
  canceled: "Zrušeno",
};

export function voucherStatusBadgeVariant(status: VoucherRequestStatus) {
  if (status === "fulfilled") return "wine" as const;
  if (status === "canceled") return "destructive" as const;
  return "outline" as const;
}

// RLS (gift_voucher_requests_select_provider) already scopes this to the
// requesting provider's own rows — no explicit providerId filter needed.
export async function getVoucherRequestsForProvider(): Promise<VoucherRequest[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("gift_voucher_requests")
    .select(VOUCHER_REQUEST_COLUMNS)
    .order("created_at", { ascending: false })
    .returns<VoucherRequest[]>();

  if (error) throw error;
  return data ?? [];
}
