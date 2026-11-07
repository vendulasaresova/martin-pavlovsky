import type { Metadata } from "next";
import { ArrowLeft, Mail } from "lucide-react";

import { requestPasswordReset } from "./actions";
import { Button } from "@/design-system/atoms/button";
import { Card, CardContent } from "@/design-system/molecules/card";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { Alert } from "@/design-system/molecules/alert";
import { TextLink } from "@/design-system/atoms/text-link";

export const metadata: Metadata = {
  title: "Zapomenuté heslo",
  robots: { index: false, follow: false },
};

// Sends a recovery link (supabase/templates/recovery.html, {{ .SiteURL
// }}/auth/confirm?token_hash=...&type=recovery) to whoever owns that
// e-mail — admin or client, requestPasswordReset doesn't care which.
// Always shows the same "pokud ten e-mail existuje" confirmation after
// submit, whether or not an account actually matched, so this page itself
// can't be used to probe which e-mails have an account.
export default async function ForgottenPasswordPage({
  searchParams,
}: PageProps<"/zapomenute-heslo">) {
  const { sent, error } = await searchParams;
  const errorMessage = Array.isArray(error) ? error[0] : error;
  const wasSent = sent === "1";

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col gap-1 text-center">
          <Eyebrow>Přihlášení</Eyebrow>
          <h1 className="text-h1">
            Zapomenuté heslo
          </h1>
          <p className="text-sm text-muted-foreground">
            Napiš e-mail, na který jsi zaregistrovaný/á — pošleme na něj odkaz
            na nové heslo.
          </p>
        </div>

        <Card className="w-full">
          <CardContent className="flex flex-col gap-6">
            {errorMessage && (
              <Alert>
                {errorMessage}
              </Alert>
            )}

            {wasSent ? (
              <p className="rounded-xl bg-accent px-4 py-3 text-sm text-accent-foreground">
                Pokud na ten e-mail existuje účet, poslali jsme na něj odkaz
                na nastavení nového hesla. Zkontroluj si i spam.
              </p>
            ) : (
              <form action={requestPasswordReset} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="email" className="text-sm font-medium">
                    E-mail
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      className="h-10 w-full rounded-xl border border-input bg-background pr-3 pl-9 text-sm outline-none transition-shadow focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring"
                    />
                  </div>
                </div>
                <Button type="submit" className="mt-2 h-10">
                  Poslat odkaz
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <TextLink
          href="/login"
          variant="quiet"
          className="flex items-center justify-center gap-1.5 text-sm"
        >
          <ArrowLeft className="size-4" />
          Zpět na přihlášení
        </TextLink>
      </div>
    </main>
  );
}
