"use client";

import { useState } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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

  return (
    <div className="flex items-center gap-1.5">
      <input
        type="hidden"
        name={name}
        value={hour && minute ? `${hour}:${minute}` : ""}
      />
      <Select value={hour || undefined} onValueChange={(v) => setHour(v ?? "")}>
        <SelectTrigger className="w-[4.5rem]">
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
        <SelectTrigger className="w-[4.5rem]">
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
