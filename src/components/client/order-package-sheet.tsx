"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { orderPackageOrPlan } from "@/app/client/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Eyebrow } from "@/components/ui/eyebrow";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { OrderableOption } from "@/lib/db/queries/services";
import { formatValidityPeriod } from "@/lib/packages";
import { TRAINER_ACCOUNT_DISPLAY } from "@/lib/payment-qr";
import { cn } from "@/lib/utils";

function formatPrice(cents: number) {
  return `${(cents / 100).toLocaleString("cs-CZ")} CZK`;
}

// A package has two options with the same serviceTypeId (5× vs. 10×) — the
// plain id isn't unique enough for the Select, so packages get the units
// folded in.
function optionKey(option: OrderableOption) {
  return option.kind === "package"
    ? `${option.serviceTypeId}:${option.units}`
    : option.serviceTypeId;
}

function optionLabel(option: OrderableOption) {
  return option.kind === "package"
    ? `${option.serviceName} · balíček ${option.units}×`
    : option.serviceName;
}

// Self-service equivalent of createAssignment (admin's "Přidat službu") —
// a client requests a package or a cyclic plan (výživa/trénink, no calendar
// slot of its own) themselves, pays the full amount via QR, and the
// provider confirms it the same way as everything else now does (see
// confirmBookingPayment's unified payments-table write). Once confirmed,
// the client books individual sessions out of it for free — same as any
// other paid balíček. Single bookable services (massages, one-off
// consultations) aren't offered here at all — those are booked with a time
// attached, via BookingSheet, not pre-bought standalone.
export function OrderPackageSheet({
  options,
  triggerClassName,
}: {
  options: OrderableOption[];
  triggerClassName?: string;
}) {
  const router = useRouter();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [open, setOpen] = useState(false);
  const [selectedKey, setSelectedKey] = useState(options[0] ? optionKey(options[0]) : "");
  const selected = options.find((o) => optionKey(o) === selectedKey);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Set once the order itself succeeds — swaps the sheet over to "here's
  // the QR to pay", same pattern BookingSheet uses for its own confirmation.
  const [confirmedQr, setConfirmedQr] = useState<{
    qrDataUrl: string;
    priceCents: number;
  } | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) setConfirmedQr(null);
    setOpen(nextOpen);
  }

  function handleSubmit() {
    if (!selected) return;
    setError(null);
    startTransition(async () => {
      const result = await orderPackageOrPlan({
        serviceTypeId: selected.serviceTypeId,
        units: selected.kind === "package" ? selected.units : null,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
      setConfirmedQr({ qrDataUrl: result.qrDataUrl, priceCents: selected.priceCents });
    });
  }

  if (options.length === 0) return null;

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger
        render={<Button type="button" variant="outline" className={cn(triggerClassName)} />}
      >
        Objednat balíček nebo plán
      </SheetTrigger>
      <SheetContent side={isDesktop ? "right" : "bottom"} className="w-full gap-0 p-0">
        {confirmedQr ? (
          <>
            <SheetTitle className="sr-only">Platba za objednávku</SheetTitle>
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex shrink-0 flex-col gap-2 border-b py-4 pr-12 pl-6">
                <Eyebrow>Objednávka uložena</Eyebrow>
                <h1 className="text-lg font-medium tracking-tight text-foreground">
                  Zaplať a je to tvoje
                </h1>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-6">
                <div className="flex flex-col items-center gap-6">
                  <div className="flex w-full items-center justify-between border-b pb-4">
                    <span className="text-sm text-muted-foreground">Částka</span>
                    <span className="text-lg font-medium tracking-tight">
                      {formatPrice(confirmedQr.priceCents)}
                    </span>
                  </div>

                  <div className="overflow-hidden rounded-2xl ring-1 ring-foreground/10">
                    <Image
                      src={confirmedQr.qrDataUrl}
                      alt="QR platba"
                      width={240}
                      height={240}
                      unoptimized
                    />
                  </div>

                  <div className="flex flex-col items-center gap-0.5 text-center text-sm text-muted-foreground">
                    <span>Naskenuj QR kód bankovní aplikací.</span>
                    <span>
                      Nebo pošli ručně na účet{" "}
                      <span className="font-medium text-foreground">{TRAINER_ACCOUNT_DISPLAY}</span>.
                    </span>
                  </div>

                  <p className="rounded-lg bg-muted px-3 py-2 text-center text-xs text-muted-foreground">
                    Jakmile platbu uvidíme, potvrdíme ji a budeš si moct navolit termíny.
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 justify-end border-t px-6 py-4">
                <Button type="button" size="xl" onClick={() => handleOpenChange(false)}>
                  Hotovo
                </Button>
              </div>
            </div>
          </>
        ) : (
          <>
            <SheetTitle className="sr-only">Objednat balíček nebo plán</SheetTitle>
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex shrink-0 flex-col gap-2 border-b py-4 pr-12 pl-6">
                <Eyebrow>Nová objednávka</Eyebrow>
                <h1 className="text-lg font-medium tracking-tight text-foreground">
                  Vyber balíček nebo plán
                </h1>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-6">
                <div className="flex flex-col gap-6">
                  <div className="flex flex-col gap-1.5">
                    <Label>Co si objednáváš</Label>
                    <Select
                      items={options.map((o) => ({ value: optionKey(o), label: optionLabel(o) }))}
                      value={selectedKey}
                      onValueChange={(v) => setSelectedKey(v ?? "")}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {options.map((o) => (
                          <SelectItem key={optionKey(o)} value={optionKey(o)}>
                            {optionLabel(o)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {selected && (
                    <div className="flex flex-col gap-1.5">
                      <Label>Cena</Label>
                      <div className="flex flex-col items-center gap-1 rounded-2xl border border-dashed bg-transparent p-4 text-center">
                        <span className="text-lg font-semibold tracking-tight text-foreground">
                          {formatPrice(selected.priceCents)}
                        </span>
                        {selected.kind === "package" && (
                          <span className="text-xs text-muted-foreground">
                            platí {formatValidityPeriod(selected.validMonths)} od zaplacení
                          </span>
                        )}
                        {selected.kind === "plan" && selected.priceNote && (
                          <span className="text-xs text-muted-foreground">
                            {selected.priceNote}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {error && (
                    <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                      {error}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 justify-end border-t px-6 py-4">
                <Button type="button" size="xl" onClick={handleSubmit} disabled={!selected || isPending}>
                  {isPending ? "Odesílám…" : "Objednat"}
                </Button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
