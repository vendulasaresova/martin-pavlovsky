"use client"

import * as React from "react"
import { cs } from "date-fns/locale"

import { Calendar } from "@/design-system/molecules/calendar"
import { Fieldset } from "@/design-system/molecules/field"
import { ToggleGroup, ToggleGroupItem } from "@/design-system/molecules/toggle-group"
import { dateKeyLocal } from "@/lib/date"
import type { BookingSlot, DaySlots } from "@/lib/booking-slots"
import { cn } from "@/lib/utils"

const toDate = (dateKey: string) => new Date(`${dateKey}T00:00:00`)

type SlotPickerProps = {
  /** Free slots grouped by day (`groupSlotsByDay`). Only days with a slot are pickable. */
  days: DaySlots[]
  /** The chosen slot's `startsAtISO`, or null. */
  value: string | null
  /** A slot was chosen (with its day), or the day changed and the choice was cleared (null). */
  onValueChange: (slot: BookingSlot | null, day: DaySlots | null) => void
  /** Any interaction with the calendar, e.g. for analytics. */
  onDateChange?: (day: DaySlots | null) => void
  className?: string
}

/**
 * Pick a free time: a month calendar, and beside it the chosen day's start times in a column exactly
 * as tall as the calendar (scrolls when a day has more). The size never changes between days,
 * the times stay beside the calendar even on a phone, and the chosen time is announced. Starts
 * on the first free day; when `days` changes it jumps to the new first day.
 */
function SlotPicker({ days, value, onValueChange, onDateChange, className }: SlotPickerProps) {
  const byKey = React.useMemo(() => new Map(days.map((day) => [day.dateKey, day])), [days])
  const [selectedKey, setSelectedKey] = React.useState<string | undefined>(days[0]?.dateKey)
  // A new set of days (another service, a refresh) re-anchors to its first day.
  const [seenDays, setSeenDays] = React.useState(days)
  if (days !== seenDays) {
    setSeenDays(days)
    setSelectedKey(days[0]?.dateKey)
  }

  const day = selectedKey ? byKey.get(selectedKey) : undefined
  if (days.length === 0) return null

  return (
    <div data-slot="slot-picker" className={cn("flex items-stretch gap-4", className)}>
      <Fieldset legend="Datum" className="shrink-0">
        <Calendar
          mode="single"
          required
          locale={cs}
          selected={day ? toDate(day.dateKey) : undefined}
          onSelect={(date) => {
            const next = date ? byKey.get(dateKeyLocal(date)) ?? null : null
            setSelectedKey(next?.dateKey)
            onDateChange?.(next)
            onValueChange(null, next)
          }}
          startMonth={toDate(days[0].dateKey)}
          endMonth={toDate(days[days.length - 1].dateKey)}
          disabled={(date) => !byKey.has(dateKeyLocal(date))}
          className="[--cell-size:--spacing(7)] sm:[--cell-size:--spacing(9)]"
        />
      </Fieldset>

      <Fieldset legend="Čas" className="w-20 shrink-0 sm:w-28">
        {/* The list doesn't count toward the row's height (absolute), so the column is
            exactly as tall as the calendar and scrolls inside. */}
        <div className="relative min-h-40 flex-1">
          <ToggleGroup
            aria-label={day ? `Volné časy, ${day.label}` : "Volné časy"}
            value={value}
            onValueChange={(startsAtISO) => {
              const slot = day?.slots.find((s) => s.startsAtISO === startsAtISO) ?? null
              onValueChange(slot, day ?? null)
            }}
            className="absolute inset-0 flex-col flex-nowrap gap-2 overflow-y-auto p-0.5"
          >
            {/* The start time only, so it fits the narrow column on a phone; the full range
                is the accessible name, and the caller shows it once a slot is chosen. */}
            {day?.slots.map((slot) => (
              <ToggleGroupItem
                key={slot.startsAtISO}
                value={slot.startsAtISO}
                aria-label={slot.timeLabel.replace("–", " až ")}
                className="w-full shrink-0 px-2 tabular-nums"
              >
                {slot.timeLabel.split("–")[0]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </Fieldset>
    </div>
  )
}

export { SlotPicker }
export type { SlotPickerProps }
