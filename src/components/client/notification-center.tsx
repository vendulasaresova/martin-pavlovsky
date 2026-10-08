"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Apple,
  Bell,
  ClipboardCheck,
  ClipboardList,
  Dumbbell,
  Ruler,
  type LucideIcon,
} from "lucide-react";

import { markNotificationsRead } from "@/app/client/actions";
import { IntakeWizard } from "@/components/client/intake-wizard";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Eyebrow } from "@/components/ui/eyebrow";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { MyAnamnesis } from "@/lib/db/queries/anamnesis";
import type { ClientNotification } from "@/lib/db/queries/notifications";
import { formatCzechDayMonth } from "@/lib/date";
import { cn } from "@/lib/utils";

// One entry per ClientNotificationType (see lib/db/mutations/notifications.ts)
// — a new trigger point just adds a row here, no schema change needed.
const NOTIFICATION_COPY: Record<string, { icon: LucideIcon; title: string }> = {
  intake_completed: { icon: ClipboardCheck, title: "Vyplnil(a) jsi dotazník" },
  nutrition_plan_assigned: { icon: Apple, title: "Nový výživový plán" },
  training_plan_assigned: { icon: Dumbbell, title: "Nový tréninkový plán" },
  measurement_added: { icon: Ruler, title: "Nové měření" },
  inbody_measurement_added: { icon: Ruler, title: "Nové InBody měření" },
};

function NotificationRow({
  notification,
  onNavigate,
}: {
  notification: ClientNotification;
  onNavigate: () => void;
}) {
  const copy = NOTIFICATION_COPY[notification.type];
  if (!copy) return null;
  const Icon = copy.icon;
  const isUnread = !notification.readAt;

  const content = (
    <div
      className={cn(
        "flex w-full items-start gap-3 rounded-md p-2 text-left transition-colors hover:bg-muted",
        isUnread && "bg-chip/50"
      )}
    >
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
        <Icon className="size-4" strokeWidth={1.5} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm font-medium">{copy.title}</span>
        {notification.body && (
          <span className="truncate text-xs text-muted-foreground">{notification.body}</span>
        )}
        <span className="text-xs text-muted-foreground">
          {formatCzechDayMonth(new Date(notification.createdAt))}
        </span>
      </div>
      {isUnread && (
        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-destructive" />
      )}
    </div>
  );

  if (notification.link) {
    return (
      <Link href={notification.link} onClick={onNavigate} className="block">
        {content}
      </Link>
    );
  }
  return content;
}

export function NotificationCenter({
  needsIntake,
  existing,
  notifications,
}: {
  needsIntake: boolean;
  existing: MyAnamnesis | null;
  notifications: ClientNotification[];
}) {
  const router = useRouter();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [listOpen, setListOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  // Optimistic — hides the intake CTA the instant the wizard is submitted,
  // without waiting for the router.refresh() below to land.
  const [dismissed, setDismissed] = useState(false);
  const [, startTransition] = useTransition();

  const showIntakeCta = needsIntake && !dismissed;
  const hasUnread = notifications.some((n) => !n.readAt);

  return (
    <>
      <Sheet
        open={listOpen}
        onOpenChange={(next) => {
          setListOpen(next);
          // Same "opening the tab clears the dot" logic as Instagram — rows
          // stay in the list either way, only read_at changes.
          if (next && hasUnread) {
            startTransition(async () => {
              await markNotificationsRead();
              router.refresh();
            });
          }
        }}
      >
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
          {(showIntakeCta || hasUnread) && (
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

          <div className="flex flex-col gap-1 overflow-y-auto px-3 py-3">
            {showIntakeCta && (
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
            )}

            {notifications.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                onNavigate={() => setListOpen(false)}
              />
            ))}

            {!showIntakeCta && notifications.length === 0 && (
              <p className="px-2 py-1.5 text-sm text-muted-foreground">
                Žádné notifikace.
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
