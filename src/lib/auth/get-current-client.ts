import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

// Re-derives the client from the current Supabase session — mirrors
// getCurrentProvider(), used by every page/action under /client.
export async function getCurrentClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: client } = await supabase
    .from("clients")
    .select("id, name, email, avatarUrl:avatar_url")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (!client) redirect("/login");

  return client;
}
