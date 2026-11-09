import Link from "next/link";
import { Mail, Phone } from "lucide-react";

import { CookieSettingsLink } from "@/components/site/cookie-consent";
import { SiteButton } from "@/components/site/site-button";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { WhatsAppIcon } from "@/design-system/atoms/whatsapp-icon";
import { FOOTER_NAV } from "@/components/site/nav";
import { TRAINER_PHONE_HREF, TRAINER_PHONE_LABEL, TRAINER_WHATSAPP_URL } from "@/lib/constants";
import { Logo } from "@/design-system/atoms/logo";
import { pageContainerVariants } from "@/design-system/layout/page-container";
import { cn } from "@/lib/utils";

// Shared closing block for every marketing page. Inverted surface
// (bg-inverse/text-inverse-foreground), same as CtaBanner right above it on
// every page that has one — deliberately no border between them, so the
// two don't read as two stacked black boxes with a seam, just one
// continuous closing band. (On the two pages with no CtaBanner —
// /rezervace, /prednasky/[id] — the hard light→dark color change is
// already a clear enough boundary on its own; no hairline needed there
// either.) The CTA points at the dedicated booking page (/rezervace) — the
// one place availability is actually read.
export function SiteFooter() {
  return (
    <footer className="bg-inverse text-inverse-foreground">
      <div className={cn(pageContainerVariants({ layout: "plain" }), "py-16")}>
        <div className="flex flex-col gap-12 sm:flex-row sm:justify-between">
          <div className="flex max-w-xs flex-col gap-4">
            <Logo />
            <p className="text-sm opacity-70">
              Výživový poradce, kondiční trenér a masér. Věda a praxe místo
              polopravd — bez výmluv.
            </p>
            <SiteButton href="/rezervace" variant="inverse" className="mt-1 w-fit">
              Domluvit úvodní setkání
            </SiteButton>
          </div>

          <div className="grid grid-cols-1 gap-10 min-[420px]:grid-cols-2 sm:gap-16">
            <div className="flex flex-col gap-3">
              <Eyebrow className="text-inverse-foreground/50">Stránky</Eyebrow>
              <ul className="flex flex-col gap-2 text-sm">
                {FOOTER_NAV.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="opacity-70 transition-opacity hover:opacity-100"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-3">
              <Eyebrow className="text-inverse-foreground/50">Kontakt</Eyebrow>
              <ul className="flex flex-col gap-2 text-sm">
                <li>
                  <a
                    href="mailto:martinpavlovsky@email.cz"
                    className="inline-flex max-w-full items-center gap-2 opacity-70 transition-opacity hover:opacity-100"
                  >
                    <Mail className="size-4 shrink-0" />
                    <span className="min-w-0 [overflow-wrap:anywhere]">
                      martinpavlovsky@email.cz
                    </span>
                  </a>
                </li>
                <li>
                  <a
                    href={TRAINER_PHONE_HREF}
                    className="inline-flex items-center gap-2 opacity-70 transition-opacity hover:opacity-100"
                  >
                    <Phone className="size-4" />
                    {TRAINER_PHONE_LABEL}
                  </a>
                </li>
                <li>
                  <a
                    href={TRAINER_WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 opacity-70 transition-opacity hover:opacity-100"
                  >
                    <WhatsAppIcon className="size-4" />
                    WhatsApp
                  </a>
                </li>
                <li className="opacity-70">Brno — Modřice · nám. SNP · Jundrov</li>
                <li>
                  {/* Plain <a>, not <Link>: a full reload leaves the
                      marketing layout's analytics scripts behind (see
                      site/analytics.tsx). */}
                  <a
                    href="/login"
                    className="opacity-70 transition-opacity hover:opacity-100"
                  >
                    Klientská zóna
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-inverse-foreground/10 pt-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p className="opacity-50">© 2026 Martin Pavlovský. Všechna práva vyhrazena.</p>
          <div className="flex gap-4">
            <Link
              href="/cookies"
              className="opacity-50 transition-opacity hover:opacity-100"
            >
              Cookies
            </Link>
            <CookieSettingsLink className="cursor-pointer opacity-50 transition-opacity hover:opacity-100" />
          </div>
        </div>
      </div>
    </footer>
  );
}
