import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/design-system/molecules/card";
import { cn } from "@/lib/utils";

// Shared card shape for the public site's "Služby" tiles and the client
// zone's dashboard tiles: icon + title + arrow up top, arbitrary content
// pinned to the bottom. Always gets the elevated shape (no border); the
// shadow/hover-lift/press only kicks in when `href` makes it an actual
// link — a static Tile (no href) shouldn't look pressable.
// "default" is the compact KZ dashboard sizing; "lg" is the public site's
// bigger icon/title, used for the marketing page's "Služby" tiles.
export function Tile({
  title,
  icon: Icon,
  href,
  size = "default",
  className,
  children,
}: {
  title: string;
  icon?: LucideIcon;
  href?: string;
  size?: "default" | "lg";
  className?: string;
  children?: ReactNode;
}) {
  const content = (
    <Card interactive={!!href} className={cn("h-full", className)}>
      <CardContent className="flex h-full flex-col gap-6">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            {Icon && (
              <Icon
                className={cn(
                  "shrink-0 text-foreground",
                  size === "lg" ? "size-6" : "size-4"
                )}
                strokeWidth={1.5}
              />
            )}
            <h3
              className={cn(
                "leading-snug font-medium text-foreground",
                size === "lg" ? "text-lg" : "text-sm"
              )}
            >
              {title}
            </h3>
          </div>
          <ArrowUpRight className="size-4 shrink-0 text-muted-foreground/60" />
        </div>
        {children && <div className="mt-auto flex flex-col gap-3">{children}</div>}
      </CardContent>
    </Card>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}
