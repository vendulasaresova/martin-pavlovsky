"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, ChevronRight } from "lucide-react";

import { createClientBooking } from "@/app/client/actions";
import { BookingSheet } from "@/components/client/booking-sheet";
import { Button } from "@/design-system/atoms/button";
import { SLOT_REMINDER_SNOOZE_COOKIE } from "@/lib/constants";
import { formatCzechShortDate, formatCzechTime } from "@/lib/date";
import { TRAINER_ACCOUNT_DISPLAY } from "@/lib/payment-qr";
import { Alert } from "@/design-system/molecules/alert";
import { ToggleGroup, ToggleGroupItem } from "@/design-system/molecules/toggle-group";
import { StatusBadge } from "@/design-system/molecules/status-badge";
import { ActionCard } from "@/design-system/molecules/action-card";
import { PaymentQr } from "@/design-system/organisms/payment-qr";
import { formatPrice } from "@/lib/price";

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
    <ActionCard
      icon={<CalendarPlus strokeWidth={1.5} />}
      title="Nejbližší volné termíny"
      description={`${service.name}: kdyby se ti hodilo navázat, tady jsou nejbližší volná místa.`}
    >
      {error && <Alert>{error}</Alert>}
      {booked ? (
        <div className="flex flex-col items-start gap-3">
          <StatusBadge status="confirmed">Zarezervováno</StatusBadge>
          {/* Only when the booking actually needed a fresh payment —
              null when an already-paid balíček covered it outright. */}
          {qrDataUrl && (
            <PaymentQr
              qrDataUrl={qrDataUrl}
              amount={service.priceCents != null ? formatPrice(service.priceCents) : undefined}
              account={TRAINER_ACCOUNT_DISPLAY}
              note="Termín ti držíme 24 hodin."
              size="sm"
            />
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
              triggerLabel={
                <>
                  Další termíny
                  <ChevronRight aria-hidden />
                </>
              }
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
    </ActionCard>
  );
}
