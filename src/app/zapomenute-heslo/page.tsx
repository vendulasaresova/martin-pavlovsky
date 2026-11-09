import type { Metadata } from "next";
import { ArrowLeft, Mail } from "lucide-react";

import { requestPasswordReset } from "./actions";
import { Card, CardContent } from "@/design-system/molecules/card";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { Alert } from "@/design-system/molecules/alert";
import { TextLink } from "@/design-system/atoms/text-link";
import { Field } from "@/design-system/molecules/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/design-system/molecules/input-group";
import { SubmitButton } from "@/design-system/atoms/submit-button";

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
              <Alert variant="success">
                Pokud na ten e-mail existuje účet, poslali jsme na něj odkaz
                na nastavení nového hesla. Zkontroluj si i spam.
              </Alert>
            ) : (
              <form action={requestPasswordReset} className="flex flex-col gap-4">
                <Field label="E-mail">
                  <InputGroup>
                    <InputGroupAddon>
                      <Mail />
                    </InputGroupAddon>
                    <InputGroupInput name="email" type="email" autoComplete="email" required />
                  </InputGroup>
                </Field>
                <SubmitButton size="xl" className="mt-2 w-full" loadingText="Odesílám…">
                  Poslat odkaz
                </SubmitButton>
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
