import type { ReactNode } from "react";
import { Check } from "lucide-react";

import { InlineBookingCta } from "@/components/site/inline-booking-panel";
import { SiteButton } from "@/components/site/site-button";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────
// Shared layout primitives for the marketing pages. Every public page is
// built from these three so spacing, max-width, heading sizes and the
// eyebrow-over-title rhythm stay identical across the site.
// ─────────────────────────────────────────────────────────────────────────

const CONTAINER = "mx-auto w-full max-w-6xl px-6";

// Top-of-page block: eyebrow → h1 → lead → optional actions. One per page.
export function PageHero({
  eyebrow,
  title,
  lead,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="border-b border-border/60">
      <div className={cn(CONTAINER, "pt-14 pb-14 sm:pt-20 sm:pb-16")}>
        <div className="flex max-w-2xl flex-col gap-5">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="text-4xl font-medium tracking-tight text-balance sm:text-5xl">
            {title}
          </h1>
          {lead && (
            <p className="text-lg text-muted-foreground text-pretty">{lead}</p>
          )}
          {children && (
            <div className="mt-2 flex flex-wrap items-center gap-3">{children}</div>
          )}
        </div>
      </div>
    </section>
  );
}

// Standard content section: optional eyebrow/title/description header, then
// arbitrary children. Thin bottom border gives the page a scannable rhythm
// — pass `bordered={false}` for the rare section that shouldn't have one
// (e.g. one that already separates itself with its own background colour).
// `action` sits top-right of the header, next to the title — a ghost
// link/button for "see all" or "show more" affordances (e.g. the
// homepage's services and lectures sections), not a second header row.
export function Section({
  id,
  eyebrow,
  title,
  description,
  action,
  children,
  className,
  bordered = true,
}: {
  id?: string;
  eyebrow?: string;
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
  bordered?: boolean;
}) {
  const hasHeader = eyebrow || title || description || action;

  return (
    <section
      id={id}
      className={cn(bordered && "border-b border-border/60", className)}
    >
      <div className={cn(CONTAINER, "py-16 sm:py-20")}>
        {hasHeader && (
          <div className="mb-10 flex flex-wrap items-start justify-between gap-4">
            <div className="flex max-w-2xl flex-col gap-3">
              {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
              {title && (
                <h2 className="text-3xl font-medium tracking-tight text-balance">
                  {title}
                </h2>
              )}
              {description && (
                <p className="text-lg text-muted-foreground text-pretty">
                  {description}
                </p>
              )}
            </div>
            {action && <div className="shrink-0">{action}</div>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

// Wine-check bullet list — the site's one recurring "what you get" pattern.
export function FeatureList({
  items,
  className,
}: {
  items: string[];
  className?: string;
}) {
  return (
    <ul className={cn("flex flex-col gap-3 text-muted-foreground", className)}>
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5">
          <Check className="mt-0.5 size-4 shrink-0 text-wine" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

// Repeated closing call-to-action, identical on every subpage.
export function CtaBanner({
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
    <section className="bg-inverse text-inverse-foreground">
      <div
        className={cn(
          CONTAINER,
          "flex flex-col items-center gap-6 py-16 text-center sm:py-20"
        )}
      >
        <h2 className="max-w-xl text-3xl font-medium tracking-tight text-balance">
          {title}
        </h2>
        <p className="max-w-md opacity-70 text-pretty">{description}</p>
        <div className="mt-2 flex w-full flex-wrap items-center justify-center gap-3">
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
        </div>
      </div>
    </section>
  );
}
