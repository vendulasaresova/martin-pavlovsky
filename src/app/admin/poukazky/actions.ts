"use server";

import { revalidatePath } from "next/cache";

import { getProviderContext } from "@/lib/auth/get-current-provider";

// Marks a request fulfilled once Martin has arranged payment and sent the
// voucher by hand — voucherCode is just a record of what he sent (his own
// numbering), never generated or validated by the app. No Stripe account
// exists yet (see payments.isMock / gift_voucher_requests' own comment).
export async function fulfillVoucherRequest(requestId: string, formData: FormData) {
  const { provider, supabase } = await getProviderContext();

  const voucherCode = String(formData.get("voucherCode") ?? "").trim();
  const adminNote = String(formData.get("adminNote") ?? "").trim();

  const { error } = await supabase
    .from("gift_voucher_requests")
    .update({
      status: "fulfilled",
      voucher_code: voucherCode || null,
      admin_note: adminNote || null,
      fulfilled_at: new Date().toISOString(),
    })
    .eq("id", requestId)
    .eq("provider_id", provider.id);

  if (error) {
    console.error("fulfillVoucherRequest failed:", error);
    return;
  }

  revalidatePath("/admin/poukazky");
}

export async function cancelVoucherRequest(requestId: string) {
  const { provider, supabase } = await getProviderContext();

  const { error } = await supabase
    .from("gift_voucher_requests")
    .update({ status: "canceled" })
    .eq("id", requestId)
    .eq("provider_id", provider.id);

  if (error) {
    console.error("cancelVoucherRequest failed:", error);
    return;
  }

  revalidatePath("/admin/poukazky");
}
