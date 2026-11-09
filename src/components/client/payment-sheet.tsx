"use client";

import { useState } from "react";

import { Button } from "@/design-system/atoms/button";
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/design-system/organisms/sheet";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { TRAINER_ACCOUNT_DISPLAY } from "@/lib/payment-qr";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/price";
import { PaymentQr } from "@/design-system/organisms/payment-qr";

// Real bank QR (SPAYD, see payment-qr.ts) instead of the old mock Stripe
// checkout — no payment gateway, no account of our own with a processor,
// just a QR a banking app scans into a prefilled transfer. There's
// deliberately no "Zaplatit" self-confirm here: a real transfer needs the
// trainer to actually see it land and confirm it (RecordPaymentDialog,
// admin/clients/page.tsx) — the same flow already used for cash, so this
// doesn't need a parallel confirmation path of its own.
export function PaymentSheet({
  serviceName,
  priceCents,
  currency,
  qrDataUrl,
  triggerClassName,
}: {
  serviceName: string;
  priceCents: number;
  currency: string;
  qrDataUrl: string;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button type="button" size="xl" className={cn(triggerClassName)} />}
      >
        Zaplatit
      </SheetTrigger>
      <SheetContent>
        <SheetTitle className="sr-only">Platba za {serviceName}</SheetTitle>
        <div className="flex min-h-0 flex-1 flex-col">
          <SheetHeader>
            <Eyebrow>Platba</Eyebrow>
            <h1 className="text-h2 text-foreground">
              {serviceName}
            </h1>
          </SheetHeader>

          <SheetBody>
            <PaymentQr
              qrDataUrl={qrDataUrl}
              amount={formatPrice(priceCents, currency)}
              account={TRAINER_ACCOUNT_DISPLAY}
              note="Jakmile platbu uvidíme, potvrdíme ji a uvidíš to tady i v historii plateb."
            />
          </SheetBody>
        </div>
      </SheetContent>
    </Sheet>
  );
}
