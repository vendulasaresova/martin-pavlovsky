import { cache } from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

async function loadProvider(
  supabase: Awaited<ReturnType<typeof createClient>>
) {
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

// Re-derives the provider from the current Supabase session — called from
// admin/layout.tsx and independently from every admin server action, since
// a server action never trusts a client-submitted provider/owner id.
// Wrapped in React's cache: one auth check and one providers lookup per
// request, however many server components ask.
export const getCurrentProvider = cache(async () => {
  const supabase = await createClient();
  return loadProvider(supabase);
});

// Same lookup as getCurrentProvider, but also hands back the Supabase
// client it used to make it — the common shape a server action needs
// (provider to authorize the mutation, client to run it with), and saves
// the second createClient() call every action used to make right after
// calling getCurrentProvider() on its own.
export async function getProviderContext() {
  const supabase = await createClient();
  const provider = await loadProvider(supabase);
  return { provider, supabase };
}
