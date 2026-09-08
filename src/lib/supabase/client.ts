import { createBrowserClient } from "@supabase/ssr";

import { fetchWithTimeout } from "@/lib/supabase/fetch-with-timeout";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";

export function createClient() {
  return createBrowserClient(
    supabaseUrl(),
    supabasePublishableKey(),
    { global: { fetch: fetchWithTimeout } }
  );
}
