"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { orderPackageOrPlan } from "@/app/client/actions";
import { Button } from "@/design-system/atoms/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/design-system/molecules/select";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/design-system/organisms/sheet";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import type { OrderableOption } from "@/lib/db/queries/services";
import { formatValidityPeriod } from "@/lib/packages";
import { TRAINER_ACCOUNT_DISPLAY } from "@/lib/payment-qr";
import { cn } from "@/lib/utils";
import { Field } from "@/design-system/molecules/field";
import { Alert } from "@/design-system/molecules/alert";
import { formatPrice } from "@/lib/price";
import { PaymentQr } from "@/design-system/organisms/payment-qr";
import { PriceSummary } from "@/design-system/molecules/price-summary";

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
      <SheetContent>
        {confirmedQr ? (
          <>
            <SheetTitle className="sr-only">Platba za objednávku</SheetTitle>
            <div className="flex min-h-0 flex-1 flex-col">
              <SheetHeader>
                <Eyebrow>Objednávka uložena</Eyebrow>
                <h1 className="text-h2 text-foreground">
                  Zaplať a je to tvoje
                </h1>
              </SheetHeader>

              <SheetBody>
                <PaymentQr
                  qrDataUrl={confirmedQr.qrDataUrl}
                  amount={formatPrice(confirmedQr.priceCents)}
                  account={TRAINER_ACCOUNT_DISPLAY}
                  note="Jakmile platbu uvidíme, potvrdíme ji a budeš si moct navolit termíny."
                />
              </SheetBody>

              <SheetFooter>
                <Button type="button" size="xl" onClick={() => handleOpenChange(false)}>
                  Hotovo
                </Button>
              </SheetFooter>
            </div>
          </>
        ) : (
          <>
            <SheetTitle className="sr-only">Objednat balíček nebo plán</SheetTitle>
            <div className="flex min-h-0 flex-1 flex-col">
              <SheetHeader>
                <Eyebrow>Nová objednávka</Eyebrow>
                <h1 className="text-h2 text-foreground">
                  Vyber balíček nebo plán
                </h1>
              </SheetHeader>

              <SheetBody>
                <div className="flex flex-col gap-6">
                  <Field label="Co si objednáváš">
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
                  </Field>

                  {selected && (
                    <div className="flex flex-col gap-1.5">
                      <p className="text-sm leading-none font-medium">Cena</p>
                      <PriceSummary
                        price={formatPrice(selected.priceCents)}
                        caption={
                          selected.kind === "package"
                            ? `platí ${formatValidityPeriod(selected.validMonths)} od zaplacení`
                            : selected.priceNote
                        }
                      />
                    </div>
                  )}

                  {error && (
                    <Alert>
                      {error}
                    </Alert>
                  )}
                </div>
              </SheetBody>

              <SheetFooter>
                <Button type="button" size="xl" onClick={handleSubmit} disabled={!selected} loading={isPending} loadingText="Odesílám…">
                  Objednat
                </Button>
              </SheetFooter>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
