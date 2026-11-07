"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu } from "lucide-react";
import { useEffect, useState } from "react";

import { IconButton } from "@/design-system/atoms/icon-button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/design-system/organisms/sheet";
import { MARKETING_NAV } from "@/components/site/nav";
import { cn } from "@/lib/utils";
import { currentPageProps } from "@/design-system/layout/nav";

// Flush full-width panel, edge to edge — no pill, no page margin.
// Transparent (no background/border) until the page scrolls even a
// little, then fades in the same panel look the app's other sticky
// headers use (admin/client layouts). Below lg everything collapses into
// a Sheet.
export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // Desktop dropdowns open on hover/focus-within (pure CSS). Navigation is
  // client-side, so after a click the header stays mounted with the cursor
  // still over it and the clicked link still focused — the dropdown would
  // stay open on the new page. Clicking a link inside a dropdown dismisses
  // it until the pointer leaves that menu item.
  const [dismissed, setDismissed] = useState<string | null>(null);

  const dismissDropdown = (href: string) => {
    setDismissed(href);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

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
              <div
                key={item.href}
                className="group relative"
                onMouseLeave={() => setDismissed(null)}
              >
                <Link
                  href={item.href}
                  {...currentPageProps(isActive(item.href))}
                  onClick={item.children ? () => dismissDropdown(item.href) : undefined}
                  className={cn(
                    "inline-flex items-center gap-1 transition-colors hover:text-foreground",
                    isActive(item.href) ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  {item.label}
                  {item.children && (
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        "size-3.5 transition-transform duration-200",
                        dismissed !== item.href &&
                          "group-hover:rotate-180 group-focus-within:rotate-180"
                      )}
                    />
                  )}
                </Link>
                {item.children && (
                  <div
                    className={cn(
                      "invisible absolute -left-3 top-full z-50 cursor-pointer pt-2",
                      dismissed !== item.href &&
                        "group-hover:visible group-focus-within:visible"
                    )}
                  >
                    <div className="flex w-40 flex-col rounded-lg border border-border bg-background py-1 shadow-sm">
                      {item.children.map((child) => (
                        <Link
                          key={child.href}
                          href={child.href}
                          {...currentPageProps(isActive(child.href))}
                          onClick={() => dismissDropdown(item.href)}
                          className={cn(
                            "px-3 py-1.5 text-sm transition-colors hover:text-foreground",
                            isActive(child.href) ? "text-foreground" : "text-muted-foreground"
                          )}
                        >
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </nav>
          <span className="h-4 w-px bg-border" aria-hidden="true" />
          {/* Plain <a> (full reload) so the marketing-only analytics
              scripts don't carry over into the client zone. */}
          <a
            href="/login"
            className="px-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Přihlásit se
          </a>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={
                <IconButton
                  variant="ghost"
                  aria-label="Otevřít menu"
                />
              }
            >
              <Menu />
            </SheetTrigger>
            <SheetContent side="right" className="flex w-72 flex-col">
              <SheetTitle className="p-4 text-sm font-semibold tracking-[0.12em] uppercase">
                Martin Pavlovský
              </SheetTitle>
              <nav className="flex flex-1 flex-col gap-1 px-2">
                {MARKETING_NAV.map((item) => (
                  <div key={item.href} className="flex flex-col">
                    <SheetClose
                      render={
                        <Link
                          href={item.href}
                          {...currentPageProps(isActive(item.href))}
                          className={cn(
                            "rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted",
                            isActive(item.href) && "bg-muted"
                          )}
                        />
                      }
                    >
                      {item.label}
                    </SheetClose>
                    {item.children && (
                      <div className="ml-5 flex flex-col border-l border-border/60 pl-2">
                        {item.children.map((child) => (
                          <SheetClose
                            key={child.href}
                            render={
                              <Link
                                href={child.href}
                                {...currentPageProps(pathname === child.href)}
                                className={cn(
                                  "rounded-lg px-3 py-2 text-sm transition-colors hover:bg-muted",
                                  isActive(child.href) ? "bg-muted text-foreground" : "text-muted-foreground"
                                )}
                              />
                            }
                          >
                            {child.label}
                          </SheetClose>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </nav>
              <div className="p-4">
                <SheetClose
                  render={
                    <a
                      href="/login"
                      className="flex h-10 w-full items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80"
                    />
                  }
                >
                  Přihlásit se
                </SheetClose>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
