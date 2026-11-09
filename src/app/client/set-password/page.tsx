import { redirect } from "next/navigation";

import { setClientPassword } from "@/app/client/actions";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { createClient } from "@/lib/supabase/server";
import { Alert } from "@/design-system/molecules/alert";
import { Field } from "@/design-system/molecules/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/design-system/molecules/input-group";
import { SubmitButton } from "@/design-system/atoms/submit-button";
import { Card, CardContent } from "@/design-system/molecules/card";
import { Lock } from "lucide-react";

export default async function SetPasswordPage({
  searchParams,
}: PageProps<"/client/set-password">) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { error } = await searchParams;
  const errorMessage = Array.isArray(error) ? error[0] : error;

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col gap-1 text-center">
          <Eyebrow>Klientská zóna</Eyebrow>
          <h1 className="text-h1">
            Nastav si heslo
          </h1>
          <p className="text-sm text-muted-foreground">
            Ať se příště můžeš přihlásit rovnou e-mailem a heslem.
          </p>
        </div>

        {errorMessage && (
          <Alert>
            {errorMessage}
          </Alert>
        )}

        <Card className="w-full">
          <CardContent>
            <form action={setClientPassword} className="flex flex-col gap-4">
              <Field label="Heslo" description="Aspoň 8 znaků.">
                <InputGroup>
                  <InputGroupAddon>
                    <Lock />
                  </InputGroupAddon>
                  <InputGroupInput name="password" type="password" autoComplete="new-password" required minLength={8} />
                </InputGroup>
              </Field>
              <SubmitButton size="xl" className="mt-2 w-full" loadingText="Ukládám…">
                Uložit heslo
              </SubmitButton>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
