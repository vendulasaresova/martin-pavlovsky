import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { claimAccessFromLink } from "../actions";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { LinkButton } from "@/design-system/atoms/link-button";
import { SubmitButton } from "@/design-system/atoms/submit-button";
import { Card, CardContent } from "@/design-system/molecules/card";
import { accessLinkFallbackPath, verifyClientAccessLink } from "@/lib/client-access-link";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Založit přístup do klientské zóny",
  robots: { index: false, follow: false },
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

// Landing page of the "Založit přístup" button in an order e-mail (signed
// link, see lib/client-access-link.ts). Opening it changes nothing, so a mail
// scanner that opens the link first can't use it up; the account is only
// created by the button (claimAccessFromLink).
export default async function AccessLinkPage({
  searchParams,
}: PageProps<"/zalozit-pristup/odkaz">) {
  const params = await searchParams;
  const link = { e: first(params.e), x: first(params.x), s: first(params.s) };
  const check = verifyClientAccessLink(link);
  if (!check.ok) redirect(accessLinkFallbackPath(check));

  const { data: client } = await createAdminClient()
    .from("clients")
    .select("authUserId:auth_user_id")
    .eq("email", check.email)
    .maybeSingle<{ authUserId: string | null }>();

  if (!client) redirect(`/zalozit-pristup?${new URLSearchParams({ email: check.email })}`);

  const hasAccount = !!client.authUserId;

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col gap-1 text-center">
          <Eyebrow>Klientská zóna</Eyebrow>
          <h1 className="text-h1">{hasAccount ? "Přístup už máš" : "Založit přístup"}</h1>
          <p className="text-sm text-muted-foreground">
            {hasAccount
              ? "Klientskou zónu máš založenou, stačí se přihlásit."
              : `Nastavíš si heslo k e-mailu ${check.email} a příště se přihlásíš rovnou.`}
          </p>
        </div>

        <Card className="w-full">
          <CardContent>
            {hasAccount ? (
              <LinkButton href="/login" size="xl" className="w-full">
                Přihlásit se
              </LinkButton>
            ) : (
              <form action={claimAccessFromLink}>
                <input type="hidden" name="e" value={link.e} />
                <input type="hidden" name="x" value={link.x} />
                <input type="hidden" name="s" value={link.s} />
                <SubmitButton size="xl" className="w-full" loadingText="Zakládám…">
                  Nastavit heslo
                </SubmitButton>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
