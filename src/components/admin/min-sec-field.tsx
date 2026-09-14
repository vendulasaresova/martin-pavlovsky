"use client";

import { useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

// 9:59 — minutes stays a single digit (native max="9" on that field).
const MAX_SECONDS = 9 * 60 + 59;

function parseMinSec(value: string) {
  const match = value.match(/^(\d+):(\d{1,2})$/);
  return match ? { minutes: match[1], seconds: match[2] } : { minutes: "", seconds: "" };
}

// Same design/interaction as the opakování fields (see AutoSubmitTextField's
// type="number" usage) — real <input type="number"> fields, so the spin
// arrows are the browser's own (hover/focus-only by default, no CSS needed)
// and always step from whatever's actually in the field, not from a custom
// JS stepper that could drift out of sync with it. Odpočinek needs two
// numbers (minuty:vteřiny) rather than one, so this is minutes and seconds
// side by side, joined by ":", each with its own native spinner — a hidden
// input carries the combined "m:ss" under the real field `name` for the
// form to submit. Seconds steps by 5 and is deliberately left unclamped on
// the input itself (no min/max) so overflow/underflow reaches
// normalizeAndSet, which carries it into/out of minutes — that's how
// "2:55, step up once → 3:00" falls out.
export function MinSecField({
  name,
  defaultValue,
  className,
  placeholder,
}: {
  name: string;
  defaultValue: string;
  className?: string;
  placeholder?: string;
}) {
  const placeholderParts = parseMinSec(placeholder ?? "");

  const [prevDefaultValue, setPrevDefaultValue] = useState(defaultValue);
  const [minutes, setMinutes] = useState(() => parseMinSec(defaultValue).minutes);
  const [seconds, setSeconds] = useState(() => parseMinSec(defaultValue).seconds);
  const lastSubmitted = useRef(defaultValue);
  const minutesRef = useRef<HTMLInputElement>(null);

  // React's documented "adjusting state when a prop changes" pattern (no
  // effect) — belt-and-suspenders alongside SetRow's key-based remount, in
  // case a value that arrived from elsewhere (série 1's cascade landing on
  // this série) ever reaches this field without a fresh mount.
  if (defaultValue !== prevDefaultValue) {
    setPrevDefaultValue(defaultValue);
    const parsed = parseMinSec(defaultValue);
    setMinutes(parsed.minutes);
    setSeconds(parsed.seconds);
  }

  const combined =
    minutes !== "" || seconds !== ""
      ? `${minutes || "0"}:${(seconds || "0").padStart(2, "0")}`
      : "";

  function normalizeAndSet(rawMinutes: number, rawSeconds: number) {
    const total = clamp(rawMinutes * 60 + rawSeconds, 0, MAX_SECONDS);
    setMinutes(String(Math.floor(total / 60)));
    setSeconds(String(total % 60).padStart(2, "0"));
  }

  function submitIfChanged() {
    if (combined && combined !== lastSubmitted.current) {
      lastSubmitted.current = combined;
      minutesRef.current?.form?.requestSubmit();
    }
  }

  return (
    <div className={cn("flex min-w-0 flex-1 items-center gap-0.5", className)}>
      <input type="hidden" name={name} value={combined} readOnly />
      <Input
        ref={minutesRef}
        type="number"
        inputMode="numeric"
        min="0"
        max="9"
        placeholder={placeholderParts.minutes}
        value={minutes}
        onChange={(e) => {
          const raw = e.target.value;
          if (raw.trim() === "") {
            setMinutes("");
            return;
          }
          const parsed = Number(raw);
          if (Number.isFinite(parsed)) normalizeAndSet(parsed, Number(seconds) || 0);
        }}
        onBlur={submitIfChanged}
        className="min-w-0 flex-1 px-1 text-sm"
      />
      <span className="text-xs text-muted-foreground">:</span>
      <Input
        type="number"
        inputMode="numeric"
        step="5"
        placeholder={placeholderParts.seconds}
        value={seconds}
        onChange={(e) => {
          const raw = e.target.value;
          if (raw.trim() === "") {
            setSeconds("");
            return;
          }
          const parsed = Number(raw);
          if (Number.isFinite(parsed)) normalizeAndSet(Number(minutes) || 0, parsed);
        }}
        onBlur={submitIfChanged}
        className="min-w-0 flex-1 px-1 text-sm"
      />
    </div>
  );
}
