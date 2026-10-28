import type { ReactNode } from "react";

import { SiteButton, type SiteButtonVariant } from "@/components/site/site-button";

// Every booking CTA on the marketing site sends the visitor to /rezervace,
// where the date is picked — one place for booking instead of an in-place
// widget on each page.
export function InlineBookingCta({
  children,
  href = "/rezervace",
  variant = "primary",
  className,
}: {
  children: ReactNode;
  href?: string;
  variant?: SiteButtonVariant;
  className?: string;
}) {
  return (
    <SiteButton href={href} variant={variant} className={className}>
      {children}
    </SiteButton>
  );
}
