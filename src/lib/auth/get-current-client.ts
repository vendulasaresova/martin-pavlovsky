import { cache } from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

// Re-derives the client from the current Supabase session — mirrors
// getCurrentProvider(), used by every page/action under /client.
export async function getCurrentClient() {
  const client = await getOptionalCurrentClient();
  if (!client) redirect("/login");
  return client;
}

// Same lookup as getCurrentClient, but returns null instead of redirecting
// — for pages reachable both signed in and signed out (e.g. a public
// lecture page that offers one-click registration to a logged-in client
// and a name/email form to everyone else) where "not a client" is a normal
// state to render around, not an error to bounce away from.
// Wrapped in React's cache, so the layout and the page of one request share
// one auth check and one clients lookup instead of each making their own
// round trip to Supabase.
export const getOptionalCurrentClient = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: client } = await supabase
    .from("clients")
    .select("id, name, email, phone, avatarUrl:avatar_url, salutation")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  return client;
});
