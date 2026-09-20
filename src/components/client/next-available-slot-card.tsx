"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Zap } from "lucide-react";

import { createClientBooking } from "@/app/client/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatCzechDayMonth, formatCzechTime } from "@/lib/date";

// A short-notice opening (see getSoonestAvailableSlot) — one click books it
// directly with createClientBooking, same action BookingSheet's full picker
// uses, just skipping straight to a slot we already know about instead of
// making the client re-pick a service/date/time they'd otherwise pick
// exactly this way anyway.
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

  function handleBook() {
    setError(null);
    startTransition(async () => {
      const result = await createClientBooking({
        serviceTypeId,
        startsAtISO: startsAt.toISOString(),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setBooked(true);
      router.refresh();
    });
  }

  return (
    <Card className="rounded-2xl border-dashed">
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
            <Zap className="size-4" strokeWidth={1.5} />
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="font-medium text-foreground">
              Uvolnilo se místo na poslední chvíli
            </h3>
            <p className="text-sm text-muted-foreground">
              {serviceName} · {formatCzechDayMonth(startsAt)}, {formatCzechTime(startsAt)}–
              {formatCzechTime(endsAt)}
            </p>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
        </div>
        <div className="flex justify-start">
          {booked ? (
            <Badge variant="wine">
              <CheckCircle2 className="size-3.5" strokeWidth={1.75} />
              Zarezervováno
            </Badge>
          ) : (
            <Button type="button" size="xl" disabled={isPending} onClick={handleBook}>
              {isPending ? "Rezervuji…" : "Rezervovat"}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
