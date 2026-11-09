import { InlineBookingCta } from "@/components/site/inline-booking-panel";
import { SiteButton } from "@/components/site/site-button";
import { CtaBanner } from "@/design-system/layout/cta-banner";

// The web's closing banner, identical on every subpage: the design system's
// CtaBanner with the booking button (inline panel + analytics) as default.
export function BookingCtaBanner({
  title = "Domluvme si úvodní setkání.",
  description = "Nezávazné a zdarma. Projdeme, co řešíš, a ukážu ti, jak by mohla vypadat další spolupráce.",
  primaryLabel = "Vybrat termín",
  primaryHref = "/rezervace",
  secondaryLabel,
  secondaryHref,
}: {
  title?: string;
  description?: string;
  primaryLabel?: string;
  primaryHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}) {
  return (
    <CtaBanner title={title} description={description}>
      {primaryHref === "/rezervace" ? (
        <InlineBookingCta variant="inverse">{primaryLabel}</InlineBookingCta>
      ) : (
        <SiteButton href={primaryHref} variant="inverse">
          {primaryLabel}
        </SiteButton>
      )}
      {secondaryLabel && secondaryHref && (
        <SiteButton href={secondaryHref} variant="inverse-ghost">
          {secondaryLabel}
        </SiteButton>
      )}
    </CtaBanner>
  );
}
