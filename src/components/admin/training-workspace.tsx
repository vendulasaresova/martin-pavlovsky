"use client";

import { useState, type ReactNode } from "react";
import { Dumbbell } from "lucide-react";

import {
  TrainingSessionActions,
  type TrainingCopySource,
} from "@/components/admin/training-content-section";
import { ShowMoreList } from "@/components/show-more-list";
import { Card, CardContent } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { formatCzechDayMonth, formatCzechTime } from "@/lib/date";
import { cn } from "@/lib/utils";

export type AdminTrainingSession = {
  eventId: string;
  startsAt: Date;
  endsAt: Date;
  trainingPlanId: string | null;
  trainingFocus: string | null;
  // Past trainings only: whether any série has actual values logged.
  logged: boolean;
};

type Status = { label: string; tone: "muted" | "ready" | "warn" | "done" };

function statusOf(session: AdminTrainingSession, past: boolean): Status {
  if (!past) {
    return session.trainingPlanId
      ? { label: "připraveno", tone: "ready" }
      : { label: "bez obsahu", tone: "muted" };
  }
  if (!session.trainingPlanId) return { label: "bez obsahu", tone: "muted" };
  return session.logged
    ? { label: "zapsáno", tone: "done" }
    : { label: "chybí zápis", tone: "warn" };
}

function openLabel(session: AdminTrainingSession, past: boolean) {
  if (!past) return "Upravit";
  return session.logged ? "Otevřít" : "Zapsat série";
}

function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs",
        status.tone === "muted" && "text-muted-foreground",
        status.tone === "ready" && "text-foreground",
        status.tone === "warn" && "text-amber-600 dark:text-amber-400",
        status.tone === "done" && "text-emerald-600 dark:text-emerald-400"
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          status.tone === "muted" && "bg-muted-foreground/50",
          status.tone === "ready" && "bg-foreground",
          status.tone === "warn" && "bg-amber-500",
          status.tone === "done" && "bg-emerald-500"
        )}
      />
      {status.label}
    </span>
  );
}

function SessionRow({
  clientId,
  session,
  past,
  sources,
}: {
  clientId: string;
  session: AdminTrainingSession;
  past: boolean;
  sources: TrainingCopySource[];
}) {
  return (
    <Card className={cn(past && session.logged && "opacity-60")}>
      <CardContent className="flex flex-wrap items-center gap-3">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
          <Dumbbell className="size-4" strokeWidth={1.5} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm font-medium text-foreground">
            {formatCzechDayMonth(session.startsAt)}
            <span className="font-normal text-muted-foreground">
              {" · "}
              {formatCzechTime(session.startsAt)}
              {session.trainingFocus && ` · ${session.trainingFocus}`}
            </span>
          </span>
          <StatusBadge status={statusOf(session, past)} />
        </div>
        <TrainingSessionActions
          clientId={clientId}
          eventId={session.eventId}
          trainingPlanId={session.trainingPlanId}
          openLabel={openLabel(session, past)}
          sources={sources}
          canChange={!past}
        />
      </CardContent>
    </Card>
  );
}

// The admin's Trénink tab for one client — the working space for osobní
// tréninky (prepare content ahead, log sets afterwards, each training with
// a status so nothing slips) and, behind the switch, the client's plány.
// Termíny stays the plain calendar overview; its dialog only links here.
export function TrainingWorkspace({
  clientId,
  initialView = "treninky",
  sessions,
  sources,
  plansSection,
}: {
  clientId: string;
  // ?view=plany opens Plány, e.g. after deleting a plán or coming back
  // from its editor.
  initialView?: "treninky" | "plany";
  sessions: AdminTrainingSession[];
  sources: TrainingCopySource[];
  plansSection: ReactNode;
}) {
  const [view, setView] = useState<"treninky" | "plany">(initialView);
  // Captured once, like ClientMeetingsPanel — correct as of page load.
  const [now] = useState(() => Date.now());
  const upcoming = sessions
    .filter((session) => session.endsAt.getTime() >= now)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const past = sessions
    .filter((session) => session.endsAt.getTime() < now)
    .sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime());
  const [next, ...later] = upcoming;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex w-fit gap-1 rounded-full bg-muted p-1">
        {(
          [
            ["treninky", "Tréninky"],
            ["plany", "Plány"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={view === key}
            onClick={() => setView(key)}
            className={
              view === key
                ? "rounded-full bg-background px-4 py-1.5 text-sm font-medium text-foreground shadow-sm"
                : "rounded-full px-4 py-1.5 text-sm text-muted-foreground hover:text-foreground"
            }
          >
            {label}
          </button>
        ))}
      </div>

      {view === "plany" ? (
        plansSection
      ) : sessions.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Klient zatím nemá rezervovaný žádný osobní trénink.
        </p>
      ) : (
        <>
          {next && (
            <div className="flex flex-col gap-2">
              <Eyebrow>Další trénink</Eyebrow>
              <SessionRow clientId={clientId} session={next} past={false} sources={sources} />
            </div>
          )}

          {later.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-medium text-muted-foreground">Naplánované</h3>
              <ShowMoreList
                items={later}
                renderItem={(session) => (
                  <SessionRow
                    key={session.eventId}
                    clientId={clientId}
                    session={session}
                    past={false}
                    sources={sources}
                  />
                )}
              />
            </div>
          )}

          {past.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-medium text-muted-foreground">Proběhlé</h3>
              <ShowMoreList
                items={past}
                renderItem={(session) => (
                  <SessionRow
                    key={session.eventId}
                    clientId={clientId}
                    session={session}
                    past
                    sources={sources}
                  />
                )}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
