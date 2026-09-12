import type { ClientGoalHistoryRow } from "@/lib/db/queries/anamnesis";

export type GoalSnapshot = {
  primaryGoal: string | null;
  targetWeightKg: number | null;
};

export type GoalTransition = {
  createdAt: string;
  changedBy: "admin" | "client";
  note: string | null;
  from: GoalSnapshot;
  to: GoalSnapshot;
};

// client_goal_history stores the value being *replaced*, newest-first (see
// schema.ts). To render "old → new" per change: the newest row's "new" is
// the live client_anamnesis value passed in as `current`; every older row's
// "new" is simply the next-newer row's stored value. Shared by both the
// admin anamnéza page and (should it ever need it) the client zone, so the
// pairing logic lives in one place rather than being re-derived per caller.
export function pairGoalHistory(
  current: GoalSnapshot,
  history: ClientGoalHistoryRow[]
): GoalTransition[] {
  return history.map((row, i) => ({
    createdAt: row.createdAt,
    changedBy: row.changedBy,
    note: row.note,
    from: { primaryGoal: row.primaryGoal, targetWeightKg: row.targetWeightKg },
    to:
      i === 0
        ? current
        : {
            primaryGoal: history[i - 1].primaryGoal,
            targetWeightKg: history[i - 1].targetWeightKg,
          },
  }));
}

// "X kg do cíle" — only meaningful for goals with a single weight axis.
// udržení váhy/rekompozice/výkon (or no goal/target/weigh-in at all) have no
// honest directional phrasing, so this renders nothing for them rather than
// inventing one.
export function formatGoalProgress(
  primaryGoal: string | null,
  targetWeightKg: number | null,
  currentWeightKg: number | null
): string | null {
  if (!targetWeightKg || !currentWeightKg) return null;
  if (primaryGoal !== "hubnutí" && primaryGoal !== "nárůst hmotnosti") return null;

  const diff = currentWeightKg - targetWeightKg;
  if (Math.abs(diff) < 0.1) return "Cílové hmotnosti dosaženo";

  const formatted = Math.abs(diff).toLocaleString("cs-CZ", {
    maximumFractionDigits: 1,
  });

  if (primaryGoal === "hubnutí") {
    return diff > 0 ? `${formatted} kg do cíle` : `${formatted} kg pod cílem`;
  }
  return diff < 0 ? `${formatted} kg do cíle` : `${formatted} kg nad cílem`;
}
