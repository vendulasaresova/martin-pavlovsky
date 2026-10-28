import type { ReactNode } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// One button for the whole public site so size, shape and padding never
// drift between pages. Sizes to the shared "xl" Button size (h-10, px-6) —
// the same one the client zone uses — rather than its own one-off classes,
// so a roomier CTA looks identical whether it's on the marketing site or in
// the client zone; only variant/color handling is specific to this site.
// Every SiteButton carries data-cta, which site/analytics.tsx's delegated
// click listener reports as a `cta_click` event (no per-button wiring).
//
// `variant`:
//   primary        — filled, default page CTA
//   outline        — bordered, secondary action on a light surface
//   ghost          — no fill, tertiary action on a light surface
//   inverse        — filled light pill, for use on the dark (bg-inverse) bands
//   inverse-ghost  — ghost, for use on the dark bands
export type SiteButtonVariant =
  | "primary"
  | "outline"
  | "ghost"
  | "inverse"
  | "inverse-ghost";

// Exported so InlineBookingCta (site/inline-booking-panel.tsx) can render a
// plain <Button> with the exact same look as a SiteButton — it needs a real
// <button> to toggle local expand state, not a link.
export const SITE_BUTTON_BASE_VARIANT: Record<
  SiteButtonVariant,
  "default" | "outline" | "ghost"
> = {
  primary: "default",
  outline: "outline",
  ghost: "ghost",
  inverse: "default",
  "inverse-ghost": "ghost",
};

export const SITE_BUTTON_VARIANT_CLASS: Record<SiteButtonVariant, string> = {
  primary: "",
  outline: "",
  ghost: "",
  inverse: "bg-inverse-foreground text-inverse hover:bg-inverse-foreground/90",
  "inverse-ghost":
    "text-inverse-foreground hover:bg-inverse-foreground/10 hover:text-inverse-foreground",
};

export function SiteButton({
  href,
  variant = "primary",
  external,
  className,
  children,
}: {
  href: string;
  variant?: SiteButtonVariant;
  /** Force external-link behaviour; auto-detected for http(s)/mailto/tel. */
  external?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const isExternal =
    external ?? /^(https?:|mailto:|tel:)/.test(href);
  const opensNewTab = isExternal && href.startsWith("http");

  const target = isExternal ? (
    <a
      href={href}
      data-cta=""
      {...(opensNewTab
        ? { target: "_blank", rel: "noopener noreferrer" }
        : {})}
    />
  ) : (
    <Link href={href} data-cta="" />
  );

  return (
    <Button
      nativeButton={false}
      render={target}
      variant={SITE_BUTTON_BASE_VARIANT[variant]}
      size="xl"
      className={cn(
        "w-full sm:w-auto",
        // A trailing chevron (›) nudges right on hover, like the
        // "Domluvit ›" links in the /sluzby/[id] offer cards.
        "[&_.lucide-chevron-right]:transition-transform hover:[&_.lucide-chevron-right]:translate-x-0.5",
        SITE_BUTTON_VARIANT_CLASS[variant],
        className
      )}
    >
      {children}
    </Button>
  );
}
