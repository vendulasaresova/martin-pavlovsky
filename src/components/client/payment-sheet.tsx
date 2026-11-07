"use client";

import { useState } from "react";
import Image from "next/image";

import { Button } from "@/design-system/atoms/button";
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/design-system/organisms/sheet";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { TRAINER_ACCOUNT_DISPLAY } from "@/lib/payment-qr";
import { cn } from "@/lib/utils";
import { DescriptionList } from "@/design-system/molecules/description-list";
import { formatPrice } from "@/lib/price";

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
            <div className="flex flex-col items-center gap-6">
              <DescriptionList
                layout="inline"
                className="w-full border-b pb-4"
                items={[
                  {
                    label: "Částka",
                    value: <span className="text-lg tracking-tight">{formatPrice(priceCents, currency)}</span>,
                    strong: true,
                  },
                ]}
              />

              <div className="overflow-hidden rounded-2xl ring-1 ring-foreground/10">
                <Image src={qrDataUrl} alt="QR platba" width={240} height={240} unoptimized />
              </div>

              <div className="flex flex-col items-center gap-0.5 text-center text-sm text-muted-foreground">
                <span>Naskenuj QR kód bankovní aplikací.</span>
                <span>
                  Nebo pošli ručně na účet{" "}
                  <span className="font-medium text-foreground">{TRAINER_ACCOUNT_DISPLAY}</span>.
                </span>
              </div>

              <p className="rounded-lg bg-muted px-3 py-2 text-center text-xs text-muted-foreground">
                Jakmile platbu uvidíme, potvrdíme ji a uvidíš to tady i v historii plateb.
              </p>
            </div>
          </SheetBody>
        </div>
      </SheetContent>
    </Sheet>
  );
}
