"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Zap } from "lucide-react";

import { createClientBooking } from "@/app/client/actions";
import { Button } from "@/design-system/atoms/button";
import { formatCzechDayMonth, formatCzechTime } from "@/lib/date";
import { TRAINER_ACCOUNT_DISPLAY } from "@/lib/payment-qr";
import { Alert } from "@/design-system/molecules/alert";
import { StatusBadge } from "@/design-system/molecules/status-badge";
import { ActionCard } from "@/design-system/molecules/action-card";

// A slot freed up by a cancellation (see getFreedSlotForClient) — one click books it
// directly with createClientBooking, same action BookingSheet's full picker
// uses, just skipping straight to a slot we already know about instead of
// making the client re-pick a service/date/time they'd otherwise pick
// exactly this way anyway. Always pays in full (no deposit choice here —
// there's no room in this compact a card for that decision, and a
// last-minute opening is exactly the case where holding it on a 200 Kč
// deposit for 24h instead of confirming it outright would be counterproductive).
export function NextAvailableSlotCard({
  serviceTypeId,
  serviceName,
  startsAt,
  endsAt,
}: {
  serviceTypeId: string;
  serviceName: string;
  startsAt: Date;
  endsAt: Date;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [booked, setBooked] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  function handleBook() {
    setError(null);
    startTransition(async () => {
      const result = await createClientBooking({
        serviceTypeId,
        startsAtISO: startsAt.toISOString(),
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
      icon={<Zap strokeWidth={1.5} />}
      title="Uvolnilo se místo na poslední chvíli"
      description={`${serviceName} · ${formatCzechDayMonth(startsAt)}, ${formatCzechTime(startsAt)}–${formatCzechTime(endsAt)}`}
      action={
        !booked && (
          <Button type="button" size="xl" loading={isPending} loadingText="Rezervuji…" onClick={handleBook}>
            Rezervovat
          </Button>
        )
      }
    >
      {(error || booked) && (
        <div className="flex flex-col items-start gap-3">
          {error && <Alert>{error}</Alert>}
          {booked && <StatusBadge status="confirmed">Zarezervováno</StatusBadge>}
        {booked && qrDataUrl && (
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
      )}
    </ActionCard>
  );
}
