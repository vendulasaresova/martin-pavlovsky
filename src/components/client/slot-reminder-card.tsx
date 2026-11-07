"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { CalendarPlus } from "lucide-react";

import { createClientBooking } from "@/app/client/actions";
import { BookingSheet } from "@/components/client/booking-sheet";
import { Button } from "@/design-system/atoms/button";
import { Card, CardContent } from "@/design-system/molecules/card";
import { SLOT_REMINDER_SNOOZE_COOKIE } from "@/lib/constants";
import { formatCzechShortDate, formatCzechTime } from "@/lib/date";
import { TRAINER_ACCOUNT_DISPLAY } from "@/lib/payment-qr";
import { IconChip } from "@/design-system/atoms/icon-chip";
import { Alert } from "@/design-system/molecules/alert";
import { ToggleGroup, ToggleGroupItem } from "@/design-system/molecules/toggle-group";
import { StatusBadge } from "@/design-system/molecules/status-badge";

const SNOOZE_DAYS = 21;

// "Nejbližší volné termíny" — shown in place of the empty-schedule card to a
// client with nothing booked, for a service they use (getSlotReminderFor-
// Client). Deliberately calmer than the dashed "Uvolnilo se místo" card so
// that one keeps standing out as the exception. An offer, not a push: pick
// a slot or open the full picker, or "Teď ne" hides it for SNOOZE_DAYS.
// Booking mirrors NextAvailableSlotCard (one click, full payment; nothing
// to pay when a balíček already covers it).
export function SlotReminderCard({
  service,
  slots,
}: {
  service: {
    id: string;
    name: string;
    priceCents: number | null;
    currency: string;
    durationMinutes: number;
  };
  slots: { startsAt: Date; endsAt: Date }[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selected, setSelected] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [booked, setBooked] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);

  if (hidden) return null;

  function snooze() {
    document.cookie = `${SLOT_REMINDER_SNOOZE_COOKIE}=1; max-age=${SNOOZE_DAYS * 24 * 60 * 60}; path=/; samesite=lax`;
    setHidden(true);
    router.refresh();
  }

  function book() {
    if (!selected) return;
    setError(null);
    startTransition(async () => {
      const result = await createClientBooking({
        serviceTypeId: service.id,
        startsAtISO: selected.toISOString(),
        paymentChoice: "full",
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setBooked(true);
      setQrDataUrl(result.qrDataUrl);
      router.refresh();
    });
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <IconChip size="lg">
            <CalendarPlus className="size-4" strokeWidth={1.5} />
          </IconChip>
          <div className="flex flex-col gap-1">
            <h3 className="font-medium text-foreground">Nejbližší volné termíny</h3>
            <p className="text-sm text-muted-foreground">
              {service.name} — kdyby se ti hodilo navázat, tady jsou nejbližší volná místa.
            </p>
            {error && <Alert>{error}</Alert>}
          </div>
        </div>

        {booked ? (
          <div className="flex flex-col items-start gap-3">
            <StatusBadge status="confirmed">Zarezervováno</StatusBadge>
            {/* Only when the booking actually needed a fresh payment —
                null when an already-paid balíček covered it outright. */}
            {qrDataUrl && (
              <div className="flex flex-col items-start gap-2 rounded-xl bg-chip p-3">
                <div className="overflow-hidden rounded-lg ring-1 ring-foreground/10">
                  <Image src={qrDataUrl} alt="QR platba" width={140} height={140} unoptimized />
                </div>
                <p className="text-xs text-chip-foreground">
                  Zaplať přes QR nebo na účet{" "}
                  <span className="font-medium">{TRAINER_ACCOUNT_DISPLAY}</span> — termín ti
                  držíme 24 hodin.
                </p>
              </div>
            )}
          </div>
        ) : (
          <>
            <ToggleGroup
              aria-label="Volné termíny"
              value={selected ? selected.toISOString() : null}
              onValueChange={(next) => setSelected(new Date(next))}
            >
              {slots.map((slot) => (
                <ToggleGroupItem
                  key={slot.startsAt.toISOString()}
                  value={slot.startsAt.toISOString()}
                  className="tabular-nums"
                >
                  {formatCzechShortDate(slot.startsAt)} · {formatCzechTime(slot.startsAt)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <div className="flex flex-wrap items-center gap-2">
              {selected && (
                <Button type="button" size="xl" loading={isPending} loadingText="Rezervuji…" onClick={book}>
                  Rezervovat
                </Button>
              )}
              <BookingSheet
                services={[service]}
                triggerLabel="Další termíny →"
                triggerVariant="ghost"
              />
              <Button
                type="button"
                variant="ghost"
                size="xl"
                className="ml-auto text-muted-foreground"
                onClick={snooze}
              >
                Teď ne
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
