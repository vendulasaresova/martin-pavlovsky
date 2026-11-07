"use client";

import { useId, useState } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/design-system/molecules/select";
import { useFieldGroup } from "@/design-system/molecules/field";

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = ["00", "15", "30", "45"];

// No shadcn time-picker primitive exists, so this is built from two Selects
// (hour/minute) combined into one "HH:MM" hidden input — new events snap to
// 15-minute increments; existing events keep whatever exact time they were
// created with, this only constrains new entries.
export function TimePickerField({
  name,
  defaultValue,
}: {
  name: string;
  defaultValue?: string; // "HH:MM"
}) {
  const [hour, setHour] = useState(defaultValue?.slice(0, 2) ?? "");
  const [minute, setMinute] = useState(defaultValue?.slice(3, 5) ?? "");
  const groupProps = useFieldGroup();
  // Inside a Field, Base UI names both selects by the field label alone
  // ("Začátek", "Začátek"); naming each by label + its part tells them apart.
  const partId = useId();
  const partLabel = (part: "hours" | "minutes") =>
    groupProps["aria-labelledby"]
      ? { "aria-labelledby": `${groupProps["aria-labelledby"]} ${partId}-${part}` }
      : { "aria-label": part === "hours" ? "Hodiny" : "Minuty" };

  return (
    <div {...groupProps} className="flex items-center gap-1.5">
      <span id={`${partId}-hours`} hidden>
        hodiny
      </span>
      <span id={`${partId}-minutes`} hidden>
        minuty
      </span>
      <input
        type="hidden"
        name={name}
        value={hour && minute ? `${hour}:${minute}` : ""}
      />
      <Select value={hour || undefined} onValueChange={(v) => setHour(v ?? "")}>
        <SelectTrigger {...partLabel("hours")} className="w-[4.5rem]">
          <SelectValue placeholder="HH" />
        </SelectTrigger>
        <SelectContent>
          {HOURS.map((h) => (
            <SelectItem key={h} value={h}>
              {h}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span className="text-muted-foreground">:</span>
      <Select value={minute || undefined} onValueChange={(v) => setMinute(v ?? "")}>
        <SelectTrigger {...partLabel("minutes")} className="w-[4.5rem]">
          <SelectValue placeholder="MM" />
        </SelectTrigger>
        <SelectContent>
          {MINUTES.map((m) => (
            <SelectItem key={m} value={m}>
              {m}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
