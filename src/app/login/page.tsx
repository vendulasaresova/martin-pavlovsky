import type { Metadata } from "next";
import Link from "next/link";
import { Lock, Mail } from "lucide-react";

import { login } from "./actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
// Private / internal, never in search results.
export const metadata: Metadata = {
  title: "Přihlášení",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  const { error } = await searchParams;
  const errorMessage = Array.isArray(error) ? error[0] : error;

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-muted/50 px-6 py-16">
      <Card elevated className="w-full max-w-md">
        <CardContent className="flex flex-col gap-6">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex size-11 items-center justify-center rounded-full bg-wine text-sm font-semibold text-wine-foreground">
              MP
            </div>
            <div className="flex flex-col gap-1">
              <Eyebrow>Martin Pavlovský</Eyebrow>
              <h1 className="text-2xl font-medium tracking-tight">Přihlášení</h1>
            </div>
          </div>

          {errorMessage && (
            <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {errorMessage}
            </p>
          )}

          <form action={login} className="flex flex-col gap-4">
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
                  className="h-9 w-full rounded-xl border border-input bg-background pr-3 pl-9 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-sm font-medium">
                Heslo
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  className="h-9 w-full rounded-xl border border-input bg-background pr-3 pl-9 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              </div>
            </div>
            <Button type="submit" className="mt-2 h-10">
              Přihlásit se
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* No self-serve signup in this app — every client account starts as
          a row the admin creates, only "claimed" (password set) later (see
          /client/set-password). So a visitor with no account yet doesn't
          need a signup form, just a nudge toward the one real entry point:
          booking a first consultation. */}
      <Card elevated size="sm" className="w-full max-w-md">
        <CardContent className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-medium">Nemáš ještě účet?</p>
            <p className="text-xs text-muted-foreground">
              Založíme ho spolu po úvodním setkání.
            </p>
          </div>
          <Button
            variant="outline"
            className="h-10 shrink-0"
            nativeButton={false}
            render={<Link href="/rezervace" />}
          >
            Domluvit
          </Button>
        </CardContent>
      </Card>

      <Link
        href="/"
        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        ← Zpět na web
      </Link>
    </main>
  );
}
