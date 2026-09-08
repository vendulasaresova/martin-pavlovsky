import { createClient as createSupabaseClient } from "@supabase/supabase-js";

import { fetchWithTimeout } from "@/lib/supabase/fetch-with-timeout";
import { supabaseSecretKey, supabaseUrl } from "@/lib/env";

// Service-role client — bypasses RLS entirely. Server-only: never import this
// from a Client Component or leak SUPABASE_SECRET_KEY to the browser.
// Reserved for operations the caller's own session can't perform, like
// sending Supabase Auth invite emails via auth.admin.*.
export function createAdminClient() {
  return createSupabaseClient(
    supabaseUrl(),
    supabaseSecretKey(),
    {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { fetch: fetchWithTimeout },
    }
  );
}
