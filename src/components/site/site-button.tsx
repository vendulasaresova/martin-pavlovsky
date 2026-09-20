import type { ReactNode } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// One button for the whole public site so size, shape and padding never
// drift between pages. Sizes to the shared "xl" Button size (h-10, px-6) —
// the same one the client zone uses — rather than its own one-off classes,
// so a roomier CTA looks identical whether it's on the marketing site or in
// the client zone; only variant/color handling is specific to this site.
//
// `variant`:
//   primary        — filled, default page CTA
//   outline        — bordered, secondary action on a light surface
//   ghost          — no fill, tertiary action on a light surface
//   inverse        — filled light pill, for use on the dark (bg-foreground) bands
//   inverse-ghost  — ghost, for use on the dark bands
type SiteButtonVariant =
  | "primary"
  | "outline"
  | "ghost"
  | "inverse"
  | "inverse-ghost";

const BASE_VARIANT: Record<
  SiteButtonVariant,
  "default" | "outline" | "ghost"
> = {
  primary: "default",
  outline: "outline",
  ghost: "ghost",
  inverse: "default",
  "inverse-ghost": "ghost",
};

const VARIANT_CLASS: Record<SiteButtonVariant, string> = {
  primary: "",
  outline: "",
  ghost: "",
  inverse: "bg-background text-foreground hover:bg-background/90",
  "inverse-ghost":
    "text-background hover:bg-background/10 hover:text-background",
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
      {...(opensNewTab
        ? { target: "_blank", rel: "noopener noreferrer" }
        : {})}
    />
  ) : (
    <Link href={href} />
  );

  return (
    <Button
      nativeButton={false}
      render={target}
      variant={BASE_VARIANT[variant]}
      size="xl"
      className={cn(VARIANT_CLASS[variant], className)}
    >
      {children}
    </Button>
  );
}
