import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

// Re-derives the provider from the current Supabase session — called from
// admin/layout.tsx and independently from every admin server action, since
// a server action never trusts a client-submitted provider/owner id.
export async function getCurrentProvider() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: provider } = await supabase
    .from("providers")
    .select("id, name, email")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (!provider) redirect("/login");

  return provider;
}
