"use client";

import { useState } from "react";

import { BookingWidget, type DaySlots } from "@/components/booking/booking-widget";
import { cn } from "@/lib/utils";

export type MassageOption = {
  serviceTypeId: string;
  label: string;
  daySlots: DaySlots[];
};

// Length picker on top of the regular BookingWidget — each massage length
// is its own service type with its own slot list (a 90 min slot needs a
// longer free gap than a 30 min one), so switching length swaps the whole
// widget. Only lengths that actually have a free slot are passed in.
export function MassageBooking({ options }: { options: MassageOption[] }) {
  const [selectedId, setSelectedId] = useState(options[0]?.serviceTypeId);
  const selected =
    options.find((option) => option.serviceTypeId === selectedId) ?? options[0];

  if (!selected) return null;

  return (
    <div className="flex flex-col items-center gap-5">
      {options.length > 1 && (
        <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Délka masáže">
          {options.map((option) => (
            <button
              key={option.serviceTypeId}
              type="button"
              aria-pressed={option.serviceTypeId === selected.serviceTypeId}
              onClick={() => setSelectedId(option.serviceTypeId)}
              className={cn(
                "cursor-pointer rounded-full border px-4 py-1.5 text-sm transition-colors",
                option.serviceTypeId === selected.serviceTypeId
                  ? "border-transparent bg-inverse-foreground text-inverse"
                  : "border-inverse-foreground/25 hover:bg-inverse-foreground/10"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
      <div className="w-full">
        <BookingWidget
          key={selected.serviceTypeId}
          daySlots={selected.daySlots}
          serviceTypeId={selected.serviceTypeId}
        />
      </div>
    </div>
  );
}
