import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

// Landing spot for Supabase's email confirmation links (invite, magic link,
// recovery, ...) — the default template points here with ?token_hash=&type=.
// verifyOtp() exchanges that for a session; invite links additionally claim
// the pre-created clients row (see drizzle/0003_claim_client_account.sql).
// The host the link was actually opened on. In `next dev`, request.url
// reports the dev server's own hostname (localhost) even for a link opened
// on 127.0.0.1 — redirecting there dropped the session cookies verifyOtp
// had just set for 127.0.0.1, so an accepted invite landed on /login with
// no password to log in with. On Vercel both agree.
function requestOrigin(request: NextRequest) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return new URL(request.url).origin;
  const proto =
    request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol.replace(":", "");
  return `${proto}://${host}`;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const origin = requestOrigin(request);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  if (tokenHash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });

    if (!error) {
      if (type === "invite") {
        const { error: claimError } = await supabase.rpc(
          "claim_client_account"
        );
        if (claimError) {
          return NextResponse.redirect(
            `${origin}/login?error=${encodeURIComponent(
              "Pozvánku se nepodařilo spárovat s účtem."
            )}`
          );
        }
        return NextResponse.redirect(`${origin}/client/set-password`);
      }
      // Password recovery lands here the same way an invite does — a fresh
      // session, no password set to log back in with yet — so it reuses
      // the exact same "set a password" page rather than dropping the
      // client on the homepage already signed in with nowhere obvious to
      // actually change it.
      if (type === "recovery") {
        return NextResponse.redirect(`${origin}/client/set-password`);
      }
      return NextResponse.redirect(`${origin}/`);
    }
  }

  return NextResponse.redirect(
    `${origin}/login?error=${encodeURIComponent(
      "Odkaz je neplatný nebo vypršel."
    )}`
  );
}
