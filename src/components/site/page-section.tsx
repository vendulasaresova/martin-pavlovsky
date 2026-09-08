import type { ReactNode } from "react";
import { Check } from "lucide-react";

import { SiteButton } from "@/components/site/site-button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────
// Shared layout primitives for the marketing pages. Every public page is
// built from these three so spacing, max-width, heading sizes and the
// eyebrow-over-title rhythm stay identical across the site.
// ─────────────────────────────────────────────────────────────────────────

const CONTAINER = "mx-auto w-full max-w-5xl px-6";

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
// arbitrary children. Thin top border gives the page a scannable rhythm.
export function Section({
  id,
  eyebrow,
  title,
  description,
  children,
  className,
}: {
  id?: string;
  eyebrow?: string;
  title?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const hasHeader = eyebrow || title || description;

  return (
    <section id={id} className={cn("border-b border-border/60", className)}>
      <div className={cn(CONTAINER, "py-16 sm:py-20")}>
        {hasHeader && (
          <div className="mb-10 flex max-w-2xl flex-col gap-3">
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
  title = "Domluvme si první konzultaci.",
  description = "Nezávazné a zdarma. Projdeme, co řešíš, a řekneme si, jestli si sedneme.",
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
    // Fixed dark slate rather than the shared bg-foreground/text-background
    // pair the other dark bands (footer, proof strip) use — a deliberate
    // one-off for this banner, so it doesn't flip with the theme toggle.
    <section className="bg-slate-800 text-white">
      <div
        className={cn(
          CONTAINER,
          "flex flex-col items-center gap-6 py-16 text-center sm:py-20"
        )}
      >
        <h2 className="max-w-xl text-3xl font-medium tracking-tight text-balance">
          {title}
        </h2>
        <p className="max-w-md text-white/70 text-pretty">{description}</p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <SiteButton
            href={primaryHref}
            className="bg-white text-slate-800 hover:bg-white/90"
          >
            {primaryLabel}
          </SiteButton>
          {secondaryLabel && secondaryHref && (
            <SiteButton
              href={secondaryHref}
              variant="ghost"
              className="text-white hover:bg-white/10 hover:text-white"
            >
              {secondaryLabel}
            </SiteButton>
          )}
        </div>
      </div>
    </section>
  );
}
