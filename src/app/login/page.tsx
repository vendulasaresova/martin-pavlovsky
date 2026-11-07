import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Lock, Mail } from "lucide-react";

import { login } from "./actions";
import { Button } from "@/design-system/atoms/button";
import { Card, CardContent } from "@/design-system/molecules/card";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { LinkButton } from "@/design-system/atoms/link-button";
import { Alert } from "@/design-system/molecules/alert";
// Private / internal, never in search results.
export const metadata: Metadata = {
  title: "Přihlášení",
  robots: { index: false, follow: false },
};

// Decorative collage for the photo panel — a mix across výživa and trénink
// (masáže has no photos yet, see services-content.ts). All alt="": purely
// decorative behind the gradient + tagline, same as the single hero photo
// it replaced. Same rounded-tile + gap look as PhotoCollage
// (inline-booking-panel.tsx), but a real mosaic instead of one big tile plus
// uniform small ones: two columns on a 12-row grid, each tile explicitly
// placed (col-start/row-start/row-span) so the two columns' tiles vary in
// size and don't line up row-for-row — a masonry look without an actual
// masonry layout (which wouldn't work with next/image's `fill`).
const LOGIN_COLLAGE = [
  {
    src: "/sluzby/trenink/trener-tmavsi.jpg",
    className: "col-start-1 row-start-1 row-span-6",
  },
  {
    src: "/sluzby/vyziva/avokado.jpg",
    className: "col-start-1 row-start-7 row-span-3",
  },
  {
    src: "/sluzby/vyziva/priprava.jpg",
    className: "col-start-1 row-start-10 row-span-3",
  },
  {
    src: "/photo-hero-bench.jpg",
    className: "col-start-2 row-start-1 row-span-5",
  },
  {
    src: "/sluzby/vyziva/miska.jpg",
    className: "col-start-2 row-start-6 row-span-4",
  },
  {
    src: "/sluzby/vyziva/aplikace.jpg",
    className: "col-start-2 row-start-10 row-span-3",
  },
  // cinky.jpg dropped — at this grid's narrow tile shapes it only ever
  // showed a cropped torso, neither the face nor the dumbbells that made
  // the photo worth including.
];

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  const { error } = await searchParams;
  const errorMessage = Array.isArray(error) ? error[0] : error;

  return (
    <main className="grid flex-1 lg:grid-cols-2">
      {/* Photo panel — lg+ only. bg-background (not bg-inverse) so the
          gutters between tiles match the form panel's background instead
          of reading as a separate black column. */}
      <div className="relative hidden bg-background lg:block">
        <div className="absolute inset-0 grid grid-cols-2 grid-rows-12 gap-2 p-3 sm:gap-3 sm:p-4">
          {LOGIN_COLLAGE.map((photo, index) => (
            <div
              key={photo.src}
              className={`relative overflow-hidden rounded-xl bg-muted ${photo.className}`}
            >
              <Image
                src={photo.src}
                alt=""
                fill
                sizes="25vw"
                className="object-cover"
                priority={index === 0}
              />
            </div>
          ))}
        </div>
        {/* Left band, full height and full width of the panel — covers the
            MP badge (top) and the tagline (bottom), both pinned to the left
            edge, while still fading out before it would spill past this
            panel. Fading left-to-right instead of bottom-to-top so it reads
            as one soft vignette instead of a hard seam partway down the
            panel. Starts softer than a plain dark wash (/55, not /80) —
            just enough for the text to stay readable, not a heavy tint. */}
        <div className="absolute inset-y-0 left-0 w-full bg-gradient-to-r from-black/55 to-transparent" />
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

          <Card className="w-full">
            <CardContent className="flex flex-col gap-6">
              {errorMessage && (
                <Alert>
                  {errorMessage}
                </Alert>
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
                      className="h-10 w-full rounded-xl border border-input bg-background pr-3 pl-9 text-sm outline-none transition-shadow focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="password" className="text-sm font-medium">
                      Heslo
                    </label>
                    <Link
                      href="/zapomenute-heslo"
                      className="text-xs text-muted-foreground hover:text-foreground hover:underline"
                    >
                      Zapomenuté heslo?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      id="password"
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      required
                      className="h-10 w-full rounded-xl border border-input bg-background pr-3 pl-9 text-sm outline-none transition-shadow focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring"
                    />
                  </div>
                </div>
                <Button type="submit" className="mt-2 h-10">
                  Přihlásit se
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Still no OPEN signup — a visitor with no relationship here yet
              gets nudged toward booking, not a signup form (see
              zalozit-pristup/actions.ts's own comment on the line it draws).
              Someone who already exists as a clients row (ordered, booked,
              or the admin typed them in) but never claimed it gets a real
              self-serve path instead, right below. */}
          <Card size="sm" className="w-full">
            <CardContent className="flex items-center justify-between gap-4">
              <div className="flex flex-col gap-0.5">
                <p className="text-sm font-medium">Nemáš ještě účet?</p>
                <p className="text-xs text-muted-foreground">
                  Založíme ho spolu po úvodním setkání.
                </p>
              </div>
              <LinkButton
                href="/rezervace"
                variant="outline"
                className="h-10 shrink-0"
              >
                Domluvit
              </LinkButton>
            </CardContent>
          </Card>

          <Link
            href="/zalozit-pristup"
            className="text-center text-xs text-muted-foreground hover:text-foreground hover:underline"
          >
            Něco jsi už u mě objednal/a a nemáš ještě heslo? Založit přístup
          </Link>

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
