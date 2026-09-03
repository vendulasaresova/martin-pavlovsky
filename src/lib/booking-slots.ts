import { dateKeyLocal, formatCzechShortDate, formatCzechTime } from "@/lib/date";

export type BookingSlot = { startsAtISO: string; endsAtISO: string; timeLabel: string };
export type DaySlots = { dateKey: string; label: string; slots: BookingSlot[] };

// Buckets raw available slots (from get_public_available_slots(), shared by
// the marketing site and the client zone) into per-day groups a calendar
// widget can render directly.
export function groupSlotsByDay(slots: { startsAt: Date; endsAt: Date }[]): DaySlots[] {
  const map = new Map<string, DaySlots>();
  for (const slot of slots) {
    const key = dateKeyLocal(slot.startsAt);
    let day = map.get(key);
    if (!day) {
      day = { dateKey: key, label: formatCzechShortDate(slot.startsAt), slots: [] };
      map.set(key, day);
    }
    day.slots.push({
      startsAtISO: slot.startsAt.toISOString(),
      endsAtISO: slot.endsAt.toISOString(),
      timeLabel: formatCzechTime(slot.startsAt),
    });
  }
  return Array.from(map.values());
}
