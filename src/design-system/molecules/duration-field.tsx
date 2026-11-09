"use client";

import { useRef, useState } from "react";

import { useFieldGroup } from "@/design-system/molecules/field";
import {
  InputGroup,
  InputGroupInput,
  InputGroupText,
} from "@/design-system/molecules/input-group";
import { cn } from "@/lib/utils";

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

// 9:59 — minutes stays a single digit.
const MAX_SECONDS = 9 * 60 + 59;

function parseMinSec(value: string) {
  const match = value.match(/^(\d+):(\d{1,2})$/);
  return match ? { minutes: match[1], seconds: match[2] } : { minutes: "", seconds: "" };
}

// A duration as minutes:seconds (rest between sets), posted as one hidden
// "m:ss" value with the surrounding form, which it submits on blur when the
// value changed. Inside a Field it labels itself as a group from the Field's
// label (useFieldGroup); in a table row without one, pass `label`.
//
// Two native <input type="number"> fields (minuty, vteřiny) inside one
// InputGroup box — same bordered-box treatment as the g/kcal fields in
// nutrition-plan-editor.tsx. Only the vteřiny field keeps its native spin
// arrows (minuty's are hidden via CSS — appearance:textfield / the
// webkit spin-button pseudo-elements), so there's exactly one set of
// arrows, sitting at the field's right edge same as it would on its own —
// design-identical to the opakování fields, since it *is* the same
// <input type="number"> spinner, just on the vteřiny half. Stepping only
// ever moves seconds directly; minutes only change as a side effect of
// seconds crossing 0 or 59 (2:55 stepped up once → 3:00, 3:00 stepped down
// once → 2:55) — normalizeAndSet converts to total seconds, clamps, and
// converts back, so that carry just falls out of it.
export function DurationField({
  name,
  defaultValue,
  className,
  placeholder,
  label,
}: {
  name: string;
  defaultValue: string;
  className?: string;
  placeholder?: string;
  /** Accessible name when there is no surrounding Field, e.g. „Odpočinek od“. */
  label?: string;
}) {
  const group = useFieldGroup();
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
    <InputGroup
      {...group}
      aria-label={group["aria-labelledby"] ? undefined : label}
      className={cn("min-w-0 flex-1", className)}
    >
      <input type="hidden" name={name} value={combined} readOnly />
      <InputGroupInput
        ref={minutesRef}
        aria-label="Minuty"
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
        className="w-4 flex-none pl-1.5 pr-0 text-sm [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <InputGroupText className="px-0">:</InputGroupText>
      <InputGroupInput
        aria-label="Sekundy"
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
        className="min-w-0 pl-0 pr-1.5 text-sm"
      />
    </InputGroup>
  );
}
