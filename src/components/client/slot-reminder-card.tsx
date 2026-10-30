"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { CalendarPlus, CheckCircle2 } from "lucide-react";

import { createClientBooking } from "@/app/client/actions";
import { BookingSheet } from "@/components/client/booking-sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SLOT_REMINDER_SNOOZE_COOKIE } from "@/lib/constants";
import { formatCzechShortDate, formatCzechTime } from "@/lib/date";
import { TRAINER_ACCOUNT_DISPLAY } from "@/lib/payment-qr";
import { cn } from "@/lib/utils";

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
    <Card className="rounded-2xl">
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
            <CalendarPlus className="size-4" strokeWidth={1.5} />
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="font-medium text-foreground">Nejbližší volné termíny</h3>
            <p className="text-sm text-muted-foreground">
              {service.name} — kdyby se ti hodilo navázat, tady jsou nejbližší volná místa.
            </p>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
        </div>

        {booked ? (
          <div className="flex flex-col items-start gap-3">
            <Badge variant="wine">
              <CheckCircle2 className="size-3.5" strokeWidth={1.75} />
              Zarezervováno
            </Badge>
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
            <div role="radiogroup" aria-label="Volné termíny" className="flex flex-wrap gap-2">
              {slots.map((slot) => {
                const isSelected = selected?.getTime() === slot.startsAt.getTime();
                return (
                  <button
                    key={slot.startsAt.toISOString()}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelected(isSelected ? null : slot.startsAt)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-sm tabular-nums transition-colors",
                      isSelected
                        ? "border-foreground bg-muted font-medium text-foreground"
                        : "border-input text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                    )}
                  >
                    {formatCzechShortDate(slot.startsAt)} · {formatCzechTime(slot.startsAt)}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {selected && (
                <Button type="button" size="xl" disabled={isPending} onClick={book}>
                  {isPending ? "Rezervuji…" : "Rezervovat"}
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
