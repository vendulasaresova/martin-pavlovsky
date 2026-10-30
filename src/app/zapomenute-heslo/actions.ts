"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

// Role-agnostic (admin or client, whoever has an auth account) — same
// recovery e-mail (supabase/templates/recovery.html) either way, same
// /auth/confirm?type=recovery landing spot invite already uses, same final
// "set a password" page (/client/set-password, despite the client-zone
// name — it only ever checks "is someone signed in", never a role).
// Always redirects to the same confirmation regardless of whether the
// e-mail actually matched an account — resetPasswordForEmail itself stays
// silent either way, so this can't become a way to probe which e-mails
// have an account.
export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();

  if (!email) {
    redirect(
      `/zapomenute-heslo?error=${encodeURIComponent("Vyplňte e-mail.")}`
    );
  }

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email);

  redirect("/zapomenute-heslo?sent=1");
}
