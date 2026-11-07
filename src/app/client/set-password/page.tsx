import { redirect } from "next/navigation";

import { setClientPassword } from "@/app/client/actions";
import { Button } from "@/design-system/atoms/button";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { createClient } from "@/lib/supabase/server";
import { Alert } from "@/design-system/molecules/alert";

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

        <form action={setClientPassword} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-sm font-medium">
              Heslo
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              className="h-9 rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring"
            />
          </div>
          <Button type="submit" size="xl" className="mt-2">
            Uložit heslo
          </Button>
        </form>
      </div>
    </main>
  );
}
