import type { Metadata } from "next";
import { ArrowLeft, Mail } from "lucide-react";

import { requestClientAccess } from "./actions";
import { Button } from "@/design-system/atoms/button";
import { Card, CardContent } from "@/design-system/molecules/card";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { Alert } from "@/design-system/molecules/alert";
import { TextLink } from "@/design-system/atoms/text-link";

export const metadata: Metadata = {
  title: "Založit přístup do klientské zóny",
  robots: { index: false, follow: false },
};

// Self-service twin of /zapomenute-heslo — for someone who already ordered
// or booked something (so a clients row exists for their e-mail) but never
// got, or lost, the admin's own invite e-mail. Same non-disclosure shape:
// always shows the same "pokud ten e-mail existuje" confirmation, whether
// or not a clients row actually matched (requestClientAccess).
export default async function RequestClientAccessPage({
  searchParams,
}: PageProps<"/zalozit-pristup">) {
  const { sent, error, email } = await searchParams;
  const errorMessage = Array.isArray(error) ? error[0] : error;
  const wasSent = sent === "1";
  // Prefilled when linked here with ?email= right after a public order
  // (PublicOrderSheet) — one less thing to retype at the moment it's
  // actually useful.
  const prefilledEmail = Array.isArray(email) ? email[0] : email;

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col gap-1 text-center">
          <Eyebrow>Klientská zóna</Eyebrow>
          <h1 className="text-h1">
            Založit přístup
          </h1>
          <p className="text-sm text-muted-foreground">
            Už jsi u mě něco objednal/a nebo domluvil/a, ale ještě nemáš
            přihlašovací heslo? Napiš e-mail, na který to bylo, a pošleme ti
            odkaz na nastavení.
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
                Pokud na ten e-mail něco u mě evidujeme, poslali jsme na něj
                odkaz na nastavení hesla. Zkontroluj si i spam.
              </p>
            ) : (
              <form action={requestClientAccess} className="flex flex-col gap-4">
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
                      defaultValue={prefilledEmail}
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
