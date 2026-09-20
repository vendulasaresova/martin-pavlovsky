import type { RepsMode, TrainingPlanSet } from "@/lib/db/queries/training";

// Kept in a plain module rather than exported from lib/db/queries/training.ts
// itself: that file pulls in the server-only Supabase client (next/headers),
// so a "use client" component importing a real (non-type) export from it —
// like this function — drags that whole dependency chain into the client
// bundle and Next.js refuses to build. Same reasoning as
// lib/inbody-radar-axes.ts.
//
// Shared by the admin editor and the client-facing plan view: a working
// set's number is its position among the *other working sets* of the same
// exercise — warm-ups don't consume a number, they're always shown as "W"
// instead (see the two callers).
export function setsWithWorkingNumber(
  sets: TrainingPlanSet[]
): { set: TrainingPlanSet; workingNumber: number }[] {
  return sets.reduce<{ set: TrainingPlanSet; workingNumber: number }[]>(
    (acc, set) => {
      const previousCount = acc.at(-1)?.workingNumber ?? 0;
      const workingNumber = set.isWarmup ? previousCount : previousCount + 1;
      return [...acc, { set, workingNumber }];
    },
    []
  );
}

function formatMinSec(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

// "8", "6–8" (or just one side if only one end is set), "AMRAP" when the
// exercise's repsMode is "amrap" (there's nothing numeric to show then), or
// "—" if neither end is set.
export function formatRepsInterval(
  mode: RepsMode,
  repsFrom: number | null,
  repsTo: number | null
): string {
  if (mode === "amrap") return "AMRAP";
  if (repsFrom === null && repsTo === null) return "—";
  if (repsFrom === null) return String(repsTo);
  if (repsTo === null || repsFrom === repsTo) return String(repsFrom);
  return `${repsFrom}–${repsTo}`;
}

// "1:30–2:30", or just one side ("1:30") if only one end of the range is
// set, or "—" if neither is.
export function formatRestInterval(
  fromSeconds: number | null,
  toSeconds: number | null
): string {
  if (fromSeconds === null && toSeconds === null) return "—";
  if (fromSeconds === null) return formatMinSec(toSeconds!);
  if (toSeconds === null) return formatMinSec(fromSeconds);
  if (fromSeconds === toSeconds) return formatMinSec(fromSeconds);
  return `${formatMinSec(fromSeconds)}–${formatMinSec(toSeconds)}`;
}

// "7", "7–7.5" (or just one side if only one end is set), or "—" if neither
// is — rpeFrom/rpeTo are free text (not numeric), so this is just string
// formatting, no arithmetic.
export function formatRpeInterval(
  rpeFrom: string | null,
  rpeTo: string | null
): string {
  if (!rpeFrom && !rpeTo) return "—";
  if (!rpeFrom) return rpeTo!;
  if (!rpeTo || rpeFrom === rpeTo) return rpeFrom;
  return `${rpeFrom}–${rpeTo}`;
}

// For the editable "m:ss" text inputs (one end of the range each) — "" when
// unset, so the field renders empty rather than "0:00".
export function secondsToMinSecInput(totalSeconds: number | null): string {
  return totalSeconds === null ? "" : formatMinSec(totalSeconds);
}

// Parses what a user typed into one end-of-range input: "m:ss", "mm:ss", or
// a bare number of seconds ("90"). Returns null for an empty/unparseable
// value — used by updateTrainingSet, which treats null as "clear this end".
export function parseMinSecInput(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const match = trimmed.match(/^(\d+):(\d{1,2})$/);
  if (match) {
    const minutes = Number(match[1]);
    const seconds = Number(match[2]);
    return minutes * 60 + seconds;
  }

  if (/^\d+$/.test(trimmed)) return Number(trimmed);

  return null;
}
