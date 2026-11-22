import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { fetchWithTimeout } from "@/lib/supabase/fetch-with-timeout";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";

// Refreshes the Supabase session cookie on every request and reports whether
// a user is logged in. Called from src/proxy.ts (Next 16 renamed
// middleware.ts -> proxy.ts; behavior is otherwise unchanged).
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    supabaseUrl(),
    supabasePublishableKey(),
    {
      global: { fetch: fetchWithTimeout },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // getClaims verifies the session's JWT locally against the project's
  // signing keys (it only calls the Auth server when it has to, e.g. to
  // refresh the session), instead of getUser's network round trip on every
  // request. Enough for the proxy's "logged in or not" redirect; pages and
  // actions still check the user against the Auth server themselves.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims ? { id: data.claims.sub } : null;

  return { response, user };
}
