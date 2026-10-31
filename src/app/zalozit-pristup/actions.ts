"use server";

import { redirect } from "next/navigation";

import { createAdminClient } from "@/lib/supabase/admin";

// Lets a client who already exists as a clients row (from a booking/order,
// or one the admin typed in by hand) send themselves the exact same invite
// e-mail inviteClient (admin/clients/actions.ts) would — no provider
// session needed, createAdminClient does the privileged lookup/invite
// instead. Always ends the same way regardless of whether a match was
// found, so this can't be used to probe which e-mails are clients (same
// non-disclosure shape as zapomenute-heslo's own action).
//
// Deliberately does NOT create a clients row that doesn't already exist —
// self-service only reaches this form by name, not by nothing: this app
// still doesn't want anonymous open registration (see login/page.tsx's own
// comment on why), just a faster path in for someone it already knows
// about.
export async function requestClientAccess(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();

  if (!email) {
    redirect(`/zalozit-pristup?error=${encodeURIComponent("Vyplňte e-mail.")}`);
  }

  const admin = createAdminClient();

  const { data: client } = await admin
    .from("clients")
    .select("id, salutation, authUserId:auth_user_id")
    .eq("email", email)
    .maybeSingle<{ id: string; salutation: string | null; authUserId: string | null }>();

  if (client && !client.authUserId) {
    const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { salutation: client.salutation },
    });

    // Already has an auth account under this e-mail from some other role,
    // or a fluke — either way, nothing left to do but still show the same
    // generic confirmation below.
    if (!inviteError) {
      await admin
        .from("clients")
        .update({
          invited_at: new Date().toISOString(),
          self_requested_at: new Date().toISOString(),
        })
        .eq("id", client.id);
    }
  }

  redirect("/zalozit-pristup?sent=1");
}
