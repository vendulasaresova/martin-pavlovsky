import type { ReactNode } from "react";

import { LinkButton } from "@/design-system/atoms/link-button";
import { cn } from "@/lib/utils";

// The public site's call-to-action preset: LinkButton at the roomy "xl"
// size (the same one the client zone uses), full width on phones, and
// always marked as a CTA for site/analytics.tsx's `cta_click` event.
//
// `variant`: primary (filled), outline, ghost, and inverse / inverse-ghost
// for the dark (bg-inverse) bands.
export type SiteButtonVariant =
  | "primary"
  | "outline"
  | "ghost"
  | "inverse"
  | "inverse-ghost";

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
  return (
    <LinkButton
      href={href}
      external={external}
      cta
      variant={variant === "primary" ? "default" : variant}
      size="xl"
      className={cn("w-full sm:w-auto", className)}
    >
      {children}
    </LinkButton>
  );
}
