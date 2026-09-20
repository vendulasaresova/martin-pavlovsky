"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, ClipboardList } from "lucide-react";

import { IntakeWizard } from "@/components/client/intake-wizard";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Eyebrow } from "@/components/ui/eyebrow";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { MyAnamnesis } from "@/lib/db/queries/anamnesis";
import { cn } from "@/lib/utils";

export function NotificationCenter({
  needsIntake,
  existing,
}: {
  needsIntake: boolean;
  existing: MyAnamnesis | null;
}) {
  const router = useRouter();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [listOpen, setListOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  // Optimistic — hides the dot/item the instant the wizard is submitted,
  // without waiting for the router.refresh() below to land.
  const [dismissed, setDismissed] = useState(false);

  const showNotification = needsIntake && !dismissed;

  return (
    <>
      <Sheet open={listOpen} onOpenChange={setListOpen}>
        <SheetTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              // Same "active tab" look DesktopNav gives the current page —
              // plain bg-card pill, no shadow — so the bell reads as one
              // more item in that menu, not a separately-styled floating
              // button, once the sheet is open.
              className={cn(
                "relative rounded-full",
                listOpen
                  ? "bg-card text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            />
          }
        >
          <Bell className="size-5" strokeWidth={listOpen ? 2 : 1.5} />
          {showNotification && (
            <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-destructive ring-2 ring-background" />
          )}
          <span className="sr-only">Notifikace</span>
        </SheetTrigger>
        <SheetContent
          side={isDesktop ? "right" : "bottom"}
          className="w-full gap-0 p-0"
        >
          <div className="flex shrink-0 flex-col gap-2 border-b py-4 pr-12 pl-6">
            <Eyebrow>Notifikace</Eyebrow>
            <SheetTitle className="text-lg font-medium tracking-tight text-foreground">
              Co je nového
            </SheetTitle>
          </div>

          <div className="px-3 py-3">
            {showNotification ? (
              <button
                type="button"
                onClick={() => {
                  setListOpen(false);
                  setWizardOpen(true);
                }}
                className="flex w-full cursor-pointer items-start gap-3 rounded-md p-2 text-left transition-colors hover:bg-muted"
              >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
                  <ClipboardList className="size-4" strokeWidth={1.5} />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">Něco o mě</span>
                  <span className="text-xs text-muted-foreground">
                    Vyplň krátký dotazník, ať ti to sedne na míru.
                  </span>
                </div>
              </button>
            ) : (
              <p className="px-2 py-1.5 text-sm text-muted-foreground">
                Žádné nové notifikace.
              </p>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={wizardOpen} onOpenChange={setWizardOpen}>
        <SheetContent
          side={isDesktop ? "right" : "bottom"}
          className="w-full gap-0 p-0"
        >
          <SheetTitle className="sr-only">Něco o mě</SheetTitle>
          <IntakeWizard
            existing={existing}
            onSubmitted={() => {
              setWizardOpen(false);
              setDismissed(true);
              router.refresh();
            }}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
