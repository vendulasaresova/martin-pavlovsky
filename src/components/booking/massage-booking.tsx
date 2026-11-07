"use client";

import { useState } from "react";

import { BookingWidget, type DaySlots } from "@/components/booking/booking-widget";
import { ToggleGroup, ToggleGroupItem } from "@/design-system/molecules/toggle-group";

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
        <ToggleGroup
          variant="chip"
          tone="inverse"
          aria-label="Délka masáže"
          value={selected.serviceTypeId}
          onValueChange={setSelectedId}
          className="justify-center gap-2"
        >
          {options.map((option) => (
            <ToggleGroupItem key={option.serviceTypeId} value={option.serviceTypeId}>
              {option.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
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
