"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { copyTrainingContent, createBlankTraining } from "@/app/admin/clients/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const NEW_TRAINING = "new";

export type TrainingCopySource = {
  planId: string;
  kind: "training" | "plan";
  title: string; // "Trénink 21. 10." / the plán's name
  subtitle: string | null; // zaměření
  badge: string | null; // "poslední", "předposlední"
};

// One pickable source in the copy dialog: the training (date) or plán name
// big, the zaměření small under it, a badge for the latest two trainings.
function SourceOption({
  source,
  selected,
  onSelect,
}: {
  source: TrainingCopySource;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
        selected ? "border-foreground bg-muted" : "border-input hover:bg-muted/50"
      )}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-medium">{source.title}</span>
        {source.subtitle && (
          <span className="truncate text-sm text-muted-foreground">{source.subtitle}</span>
        )}
      </span>
      {source.badge && (
        <span className="shrink-0 rounded-full bg-foreground/10 px-2 py-0.5 text-xs">
          {source.badge}
        </span>
      )}
    </button>
  );
}

// The per-training actions in the admin Trénink tab: open the content in
// the editor once there is some, otherwise fill it from scratch ("Nový")
// or by copying one of this client's trainings or plány ("Zkopírovat",
// the latest training preselected — trainings repeat for a few weeks).
// Replacing existing content asks first: its logged sets go with it.
export function TrainingSessionActions({
  clientId,
  eventId,
  trainingPlanId,
  openLabel,
  sources,
  canChange = true,
}: {
  clientId: string;
  eventId: string;
  trainingPlanId: string | null;
  openLabel: string;
  sources: TrainingCopySource[];
  // False for a past training that already has content: it's only opened
  // (to log or review), never swapped for other content.
  canChange?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [copyOpen, setCopyOpen] = useState(false);
  // A training's own content can't be its own copy source.
  const options = sources.filter((source) => source.planId !== trainingPlanId);
  const trainingOptions = options.filter((source) => source.kind === "training");
  const planOptions = options.filter((source) => source.kind === "plan");
  // NEW_TRAINING = start from scratch; otherwise the planId to copy. The
  // latest past training is preselected when there is one.
  const [sourceId, setSourceId] = useState<string>(trainingOptions[0]?.planId ?? NEW_TRAINING);

  function confirmReplace() {
    return (
      !trainingPlanId ||
      window.confirm("Nahradit obsah tréninku? Současný obsah i zapsané série se smažou.")
    );
  }

  function run(action: () => Promise<{ ok: true; planId: string } | { ok: false; error: string }>) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setCopyOpen(false);
      router.push(`/admin/clients/${clientId}/training-plans/${result.planId}`);
    });
  }

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
      {trainingPlanId && (
        <Button
          size="sm"
          nativeButton={false}
          render={<Link href={`/admin/clients/${clientId}/training-plans/${trainingPlanId}`} />}
        >
          {openLabel}
        </Button>
      )}

      {/* Without content the only button is "Upravit" too, opening this
          picker; with content "Upravit" goes to the editor and "Změnit"
          opens the picker — one consistent pair, no extra buttons. */}
      {(canChange || !trainingPlanId) && (
      <Dialog open={copyOpen} onOpenChange={setCopyOpen}>
          <DialogTrigger
            render={
              <Button size="sm" variant={trainingPlanId ? "outline" : "default"} disabled={isPending} />
            }
          >
            {/* An empty training says so on its one button. */}
            {trainingPlanId ? "Změnit" : "Naplánovat trénink"}
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{trainingPlanId ? "Změnit obsah tréninku" : "Naplánovat trénink"}</DialogTitle>
            </DialogHeader>
            <div className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto">
              <SourceOption
                source={{
                  planId: NEW_TRAINING,
                  kind: "training",
                  title: trainingPlanId ? "Nový trénink (začít znovu)" : "Nový trénink",
                  subtitle: trainingPlanId
                    ? "Současný obsah se smaže, cviky vyplníš sám."
                    : "Bez kopírování, cviky vyplníš sám.",
                  badge: null,
                }}
                selected={sourceId === NEW_TRAINING}
                onSelect={() => setSourceId(NEW_TRAINING)}
              />
              {trainingOptions.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-muted-foreground uppercase">Tréninky</span>
                  {trainingOptions.map((source) => (
                    <SourceOption
                      key={source.planId}
                      source={source}
                      selected={sourceId === source.planId}
                      onSelect={() => setSourceId(source.planId)}
                    />
                  ))}
                </div>
              )}
              {planOptions.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-muted-foreground uppercase">Plány</span>
                  {planOptions.map((source) => (
                    <SourceOption
                      key={source.planId}
                      source={source}
                      selected={sourceId === source.planId}
                      onSelect={() => setSourceId(source.planId)}
                    />
                  ))}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                size="sm"
                disabled={isPending}
                onClick={() => {
                  if (!confirmReplace()) return;
                  run(() =>
                    sourceId === NEW_TRAINING
                      ? createBlankTraining(clientId, eventId)
                      : copyTrainingContent(clientId, eventId, sourceId)
                  );
                }}
              >
                {isPending ? "Připravuji…" : sourceId === NEW_TRAINING ? "Vytvořit" : "Zkopírovat"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
