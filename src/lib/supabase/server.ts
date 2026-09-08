import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { fetchWithTimeout } from "@/lib/supabase/fetch-with-timeout";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    supabaseUrl(),
    supabasePublishableKey(),
    {
      global: { fetch: fetchWithTimeout },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component render; the proxy already
            // refreshes the session on the next request, so this is safe to skip.
          }
        },
      },
    }
  );
}
