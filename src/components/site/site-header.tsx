"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { MARKETING_NAV } from "@/components/site/nav";
import { cn } from "@/lib/utils";

// Flush full-width panel, edge to edge — no pill, no page margin.
// Transparent (no background/border) until the page scrolls even a
// little, then fades in the same panel look the app's other sticky
// headers use (admin/client layouts). Below lg everything collapses into
// a Sheet.
export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-colors",
        scrolled
          ? "border-border/60 bg-background/90 backdrop-blur-sm supports-backdrop-filter:bg-background/70"
          : "border-transparent bg-transparent"
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-6 px-6">
        <Link
          href="/"
          className="text-sm font-semibold tracking-[0.12em] whitespace-nowrap uppercase"
        >
          Martin Pavlovský
        </Link>

        {/* Nav + login grouped together on the right, not spread across
            the whole bar — reads as one cluster of actions instead of
            three independent anchors. */}
        <div className="hidden items-center gap-7 lg:flex">
          <nav className="flex items-center gap-7 text-sm">
            {MARKETING_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "transition-colors hover:text-foreground",
                  isActive(item.href) ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <span className="h-4 w-px bg-border" aria-hidden="true" />
          <Link
            href="/login"
            className="px-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Přihlásit se
          </Link>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Otevřít menu"
                />
              }
            >
              <Menu />
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetTitle className="p-4 text-sm font-semibold tracking-[0.12em] uppercase">
                Martin Pavlovský
              </SheetTitle>
              <nav className="flex flex-col gap-1 px-2">
                {MARKETING_NAV.map((item) => (
                  <SheetClose
                    key={item.href}
                    render={
                      <Link
                        href={item.href}
                        className={cn(
                          "rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted",
                          isActive(item.href) && "bg-muted"
                        )}
                      />
                    }
                  >
                    {item.label}
                  </SheetClose>
                ))}
                <SheetClose
                  render={
                    <Link
                      href="/login"
                      className="mt-1 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
                    />
                  }
                >
                  Přihlásit se
                </SheetClose>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
