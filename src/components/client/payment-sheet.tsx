"use client";

import { useState } from "react";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Eyebrow } from "@/components/ui/eyebrow";
import { useMediaQuery } from "@/hooks/use-media-query";
import { TRAINER_ACCOUNT_DISPLAY } from "@/lib/payment-qr";
import { cn } from "@/lib/utils";

function formatPrice(cents: number, currency: string) {
  return `${(cents / 100).toLocaleString("cs-CZ")} ${currency}`;
}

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
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button type="button" size="xl" className={cn(triggerClassName)} />}
      >
        Zaplatit
      </SheetTrigger>
      <SheetContent side={isDesktop ? "right" : "bottom"} className="w-full gap-0 p-0">
        <SheetTitle className="sr-only">Platba za {serviceName}</SheetTitle>
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex shrink-0 flex-col gap-2 border-b py-4 pr-12 pl-6">
            <Eyebrow>Platba</Eyebrow>
            <h1 className="text-lg font-medium tracking-tight text-foreground">
              {serviceName}
            </h1>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-6">
            <div className="flex flex-col items-center gap-6">
              <div className="flex w-full items-center justify-between border-b pb-4">
                <span className="text-sm text-muted-foreground">Částka</span>
                <span className="text-lg font-medium tracking-tight">
                  {formatPrice(priceCents, currency)}
                </span>
              </div>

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
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
