"use client";

import { useState, useTransition } from "react";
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
import { IconButton } from "@/design-system/atoms/icon-button";
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/design-system/organisms/sheet";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import type { MyAnamnesis } from "@/lib/db/queries/anamnesis";
import type { ClientNotification } from "@/lib/db/queries/notifications";
import { formatCzechDayMonth } from "@/lib/date";
import { cn } from "@/lib/utils";
import { IconChip } from "@/design-system/atoms/icon-chip";
import { ItemList, ListItem } from "@/design-system/molecules/list-item";
import { EmptyState } from "@/design-system/molecules/empty-state";

// One entry per ClientNotificationType (see lib/db/mutations/notifications.ts)
// — a new trigger point just adds a row here, no schema change needed.
const NOTIFICATION_COPY: Record<string, { icon: LucideIcon; title: string }> = {
  intake_completed: { icon: ClipboardCheck, title: "Vstupní anamnéza je odeslaná" },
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

  return (
    <ListItem
      className={cn(isUnread && "bg-chip/50")}
      href={notification.link ?? undefined}
      onActivate={notification.link ? onNavigate : undefined}
      leading={
        <IconChip size="sm">
          <Icon className="size-4" strokeWidth={1.5} />
        </IconChip>
      }
      title={copy.title}
      description={
        <>
          {notification.body && <span className="block truncate">{notification.body}</span>}
          {formatCzechDayMonth(new Date(notification.createdAt))}
        </>
      }
      trailing={isUnread && <span aria-label="Nepřečteno" className="size-2 rounded-full bg-destructive" />}
    />
  );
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
            <IconButton
              type="button"
              variant="ghost"
              size="lg"
              aria-label="Notifikace"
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
        </SheetTrigger>
        <SheetContent
         
        >
          <SheetHeader>
            <Eyebrow>Notifikace</Eyebrow>
            <SheetTitle>
              Co je nového
            </SheetTitle>
          </SheetHeader>

          <SheetBody>
            {!showIntakeCta && notifications.length === 0 ? (
              <EmptyState>Žádné notifikace.</EmptyState>
            ) : (
              <ItemList variant="divided" className="px-0">
                {showIntakeCta && (
                  <ListItem
                    onActivate={() => {
                      setListOpen(false);
                      setWizardOpen(true);
                    }}
                    leading={
                      <IconChip size="sm">
                        <ClipboardList className="size-4" strokeWidth={1.5} />
                      </IconChip>
                    }
                    title="Něco o mě"
                    description="Vyplň vstupní anamnézu, ať ti to sedne na míru."
                  />
                )}
                {notifications.map((notification) => (
                  <NotificationRow
                    key={notification.id}
                    notification={notification}
                    onNavigate={() => setListOpen(false)}
                  />
                ))}
              </ItemList>
            )}
          </SheetBody>
        </SheetContent>
      </Sheet>

      <Sheet open={wizardOpen} onOpenChange={setWizardOpen}>
        <SheetContent
         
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
