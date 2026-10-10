import type { Metadata } from "next";
import Image from "next/image";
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
    <main className="grid flex-1 lg:grid-cols-2">
      {/* Photo panel — lg+ only. Same shared hero photo as the homepage/
          trénink gallery (public/photo-hero-bench.jpg), so a redeploy that
          updates it updates this too, no second file to keep in sync. */}
      <div className="relative hidden bg-inverse lg:block">
        <Image
          src="/photo-hero-bench.jpg"
          alt=""
          fill
          sizes="50vw"
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/10" />
        <div className="relative flex h-full flex-col justify-between p-10 text-white">
          <Link
            href="/"
            className="flex size-10 items-center justify-center rounded-full bg-white/10 text-sm font-semibold backdrop-blur-sm transition-colors hover:bg-white/20"
          >
            MP
          </Link>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-white/60">Martin Pavlovský</p>
            <p className="max-w-sm text-2xl font-medium tracking-tight text-balance">
              Trénink, výživa a masáže bez výmluv.
            </p>
          </div>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex flex-col items-center justify-center gap-6 bg-background px-6 py-16">
        <div className="flex w-full max-w-sm flex-col gap-6">
          <div className="flex flex-col items-center gap-3 text-center lg:items-start lg:text-left">
            <div className="flex size-11 items-center justify-center rounded-full bg-wine text-sm font-semibold text-wine-foreground lg:hidden">
              MP
            </div>
            <div className="flex flex-col gap-1">
              <Eyebrow>Martin Pavlovský</Eyebrow>
              <h1 className="text-3xl font-medium tracking-tight">Vítej zpátky.</h1>
              <p className="text-sm text-muted-foreground">
                Přihlas se do své klientské zóny.
              </p>
            </div>
          </div>

          <Card elevated className="w-full">
            <CardContent className="flex flex-col gap-6">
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
                      className="h-10 w-full rounded-xl border border-input bg-background pr-3 pl-9 text-sm outline-none transition-shadow focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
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
                      className="h-10 w-full rounded-xl border border-input bg-background pr-3 pl-9 text-sm outline-none transition-shadow focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                    />
                  </div>
                </div>
                <Button type="submit" className="mt-2 h-10">
                  Přihlásit se
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* No self-serve signup in this app — every client account starts
              as a row the admin creates, only "claimed" (password set)
              later (see /client/set-password). So a visitor with no account
              yet doesn't need a signup form, just a nudge toward the one
              real entry point: booking a first consultation. */}
          <Card elevated size="sm" className="w-full">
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
            className="text-center text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            ← Zpět na web
          </Link>
        </div>
      </div>
    </main>
  );
}
