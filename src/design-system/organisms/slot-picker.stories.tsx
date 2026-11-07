import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { groupSlotsByDay, type BookingSlot, type DaySlots } from "@/lib/booking-slots"
import { SlotPicker } from "@/design-system/organisms/slot-picker"

// Two weeks of 15-minute slots, 9:00–12:00, weekdays only, starting next Monday.
function sampleDays(): DaySlots[] {
  const start = new Date()
  start.setDate(start.getDate() + ((8 - start.getDay()) % 7 || 7))
  const slots: { startsAt: Date; endsAt: Date }[] = []
  for (let d = 0; d < 14; d++) {
    const day = new Date(start)
    day.setDate(start.getDate() + d)
    if (day.getDay() === 0 || day.getDay() === 6) continue
    for (let m = 9 * 60; m < 12 * 60; m += 15) {
      const startsAt = new Date(day)
      startsAt.setHours(0, m, 0, 0)
      slots.push({ startsAt, endsAt: new Date(startsAt.getTime() + 15 * 60_000) })
    }
  }
  return groupSlotsByDay(slots)
}

const meta = {
  title: "Organismy/SlotPicker",
  component: SlotPicker,
  tags: ["!autodocs"],
} satisfies Meta

export default meta

function Demo() {
  const [days] = useState(sampleDays)
  const [slot, setSlot] = useState<BookingSlot | null>(null)
  const [day, setDay] = useState<DaySlots | null>(null)
  return (
    <div className="flex flex-col gap-4">
      <SlotPicker
        days={days}
        value={slot?.startsAtISO ?? null}
        onValueChange={(nextSlot, nextDay) => {
          setSlot(nextSlot)
          setDay(nextDay)
        }}
      />
      <p className="text-sm text-muted-foreground">
        {slot ? `Vybráno: ${day?.label} ${slot.timeLabel}` : "Nejdřív vyber termín"}
      </p>
    </div>
  )
}

/**
 * Kalendář a vedle něj začátky volných časů ve sloupci stejně vysokém jako kalendář (posouvá se).
 * Velikost se mezi dny nemění, časy zůstanou vedle kalendáře i na mobilu, čtečka hlásí celý
 * rozsah („09:00 až 09:15“). Používá veřejná rezervace, rezervace v klientské zóně i objednávka
 * na webu.
 */
export const Výchozí: StoryObj = { render: () => <Demo /> }
