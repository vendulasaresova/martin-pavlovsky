// Centralized, validated environment variable access for the Supabase
// clients (src/lib/supabase/*.ts). Every one of those files used to read
// process.env.X! directly — the `!` only silences TypeScript, it doesn't
// check anything at runtime, so a missing or misspelled var surfaced as an
// opaque crash deep inside a Supabase client constructor. These getters
// throw one clear error instead, the first time the var is actually used.
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing environment variable ${name} — check it's set in .env.local (see .env.local.example).`
    );
  }
  return value;
}

// Public — safe to read from a Client Component. Next.js inlines
// NEXT_PUBLIC_* vars into the browser bundle at build time.
export function supabaseUrl() {
  return required("NEXT_PUBLIC_SUPABASE_URL");
}

export function supabasePublishableKey() {
  return required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
}

// Server-only — the service-role key. Only call this from a "use server"
// file; currently that's just src/lib/supabase/admin.ts.
export function supabaseSecretKey() {
  return required("SUPABASE_SECRET_KEY");
}
