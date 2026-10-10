import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

// Landing spot for Supabase's email confirmation links (invite, magic link,
// recovery, ...) — the default template points here with ?token_hash=&type=.
// verifyOtp() exchanges that for a session; invite links additionally claim
// the pre-created clients row (see drizzle/0003_claim_client_account.sql).
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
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
