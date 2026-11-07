"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Banknote, CreditCard } from "lucide-react";

import { getAvailableSlotsForService } from "@/app/actions";
import { createClientBooking } from "@/app/client/actions";
import { Button } from "@/design-system/atoms/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/design-system/molecules/select";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/design-system/organisms/sheet";
import { Textarea } from "@/design-system/atoms/textarea";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { groupSlotsByDay, type BookingSlot, type DaySlots } from "@/lib/booking-slots";
import { SlotPicker } from "@/design-system/organisms/slot-picker";
import { TRAINER_ACCOUNT_DISPLAY } from "@/lib/payment-qr";
import { cn } from "@/lib/utils";
import { Field, Fieldset } from "@/design-system/molecules/field";
import { Alert } from "@/design-system/molecules/alert";
import { ToggleGroup, ToggleGroupItem } from "@/design-system/molecules/toggle-group";

function formatPrice(cents: number, currency: string) {
  return `${(cents / 100).toLocaleString("cs-CZ")} ${currency}`;
}

// Same 200 Kč as the storno fee (cancelMyBooking, client/actions.ts) — kept
// in sync by convention, not by import, since the real number of record is
// server-side (the 0084 migration's v_deposit_cents).
const DEPOSIT_CENTS = 20000;

// Stable reference for the "still loading" case — a fresh `[]` literal on
// every render would look "changed" to the seenDaySlots reset check below.
const EMPTY_DAY_SLOTS: DaySlots[] = [];

export function BookingSheet({
  services,
  triggerLabel = "Rezervovat termín",
  triggerClassName,
  triggerVariant,
}: {
  services: {
    id: string;
    name: string;
    priceCents: number | null;
    currency: string;
    durationMinutes: number;
  }[];
  triggerLabel?: React.ReactNode;
  triggerClassName?: string;
  // Default (Termíny) stays the solid "default" Button variant — Trénink
  // passes "outline" to match AddMeasurementDialog's own "+ Přidat měření"
  // trigger on Měření, same secondary-action weight on both tabs.
  triggerVariant?: React.ComponentProps<typeof Button>["variant"];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [serviceTypeId, setServiceTypeId] = useState(services[0]?.id ?? "");
  const selectedService = services.find((s) => s.id === serviceTypeId);

  // Slot width/spacing depends on the selected service's own duration, so
  // (unlike before, when a single fixed-60-min grid served every service)
  // the sheet has to refetch whenever that selection changes rather than
  // slicing a list handed down once from the page's initial render. Fetched
  // data is tagged with the service it's for; `loadingSlots` is just
  // "does that tag match the current selection" — derived during render
  // instead of a separate flag toggled from inside the effect (only the
  // async .then() callback sets state, never the effect body itself).
  // Also refetched on every opening of the sheet (`openCount`): a list
  // fetched once at page load went stale the moment anyone booked a slot,
  // this client included, and kept offering it until a full reload.
  const [openCount, setOpenCount] = useState(0);
  const [slotsResult, setSlotsResult] = useState<{
    serviceTypeId: string;
    openCount: number;
    daySlots: DaySlots[];
  } | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) setOpenCount((count) => count + 1);
    else setConfirmedPayment(null);
    setOpen(nextOpen);
  }

  useEffect(() => {
    if (!serviceTypeId || openCount === 0) return;
    let cancelled = false;
    getAvailableSlotsForService(serviceTypeId).then((slots) => {
      if (cancelled) return;
      setSlotsResult({
        serviceTypeId,
        openCount,
        daySlots: groupSlotsByDay(
          slots.map((s) => ({
            startsAt: new Date(s.startsAt),
            endsAt: new Date(s.endsAt),
          }))
        ),
      });
    });
    return () => {
      cancelled = true;
    };
  }, [serviceTypeId, openCount]);

  const loadingSlots =
    slotsResult?.serviceTypeId !== serviceTypeId || slotsResult.openCount !== openCount;
  const daySlots = loadingSlots ? EMPTY_DAY_SLOTS : slotsResult!.daySlots;

  const [selectedSlot, setSelectedSlot] = useState<BookingSlot | null>(null);
  const [selectedDay, setSelectedDay] = useState<DaySlots | null>(null);
  const [message, setMessage] = useState("");
  // What confirms the booking (createClientBooking, client/actions.ts):
  // either the whole price via QR, or just the 200 Kč deposit via QR with
  // the rest owed in cash at the session. Full by default — the simpler
  // of the two to explain, and nothing nudges toward leaving a balance.
  const [paymentChoice, setPaymentChoice] = useState<"full" | "deposit">("full");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Set once the booking itself succeeds and actually needs a payment (not
  // when an already-paid balíček covers it outright) — swaps the sheet's
  // body over to "here's the QR to pay" instead of closing right away, same
  // QR the client would otherwise see again later on Platby.
  const [confirmedPayment, setConfirmedPayment] = useState<{
    qrDataUrl: string;
    amountCents: number;
    cashRemainderCents: number | null;
  } | null>(null);

  // A new slot grid (another service, reopened sheet) drops the previous
  // choice — it almost certainly doesn't exist in the new grid anymore.
  // SlotPicker re-anchors its own calendar to the new first day.
  const [seenDaySlots, setSeenDaySlots] = useState(daySlots);
  if (daySlots !== seenDaySlots) {
    setSeenDaySlots(daySlots);
    setSelectedSlot(null);
    setSelectedDay(null);
  }

  if (services.length === 0) return null;

  function handleSubmit() {
    if (!selectedSlot || !serviceTypeId) return;
    setError(null);
    startTransition(async () => {
      const result = await createClientBooking({
        serviceTypeId,
        startsAtISO: selectedSlot.startsAtISO,
        message: message.trim() || undefined,
        paymentChoice,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
      if (result.qrDataUrl) {
        setConfirmedPayment({
          qrDataUrl: result.qrDataUrl,
          amountCents:
            paymentChoice === "deposit" ? DEPOSIT_CENTS : selectedService?.priceCents ?? 0,
          cashRemainderCents:
            paymentChoice === "deposit" && selectedService?.priceCents != null
              ? Math.max(selectedService.priceCents - DEPOSIT_CENTS, 0)
              : null,
        });
        return;
      }
      setOpen(false);
      setSelectedSlot(null);
      setMessage("");
    });
  }

  function handleDonePayment() {
    setOpen(false);
    setConfirmedPayment(null);
    setSelectedSlot(null);
    setMessage("");
  }

  const amountDueNow =
    selectedService?.priceCents != null
      ? paymentChoice === "deposit"
        ? DEPOSIT_CENTS
        : selectedService.priceCents
      : null;

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger
        render={
          <Button
            type="button"
            size="xl"
            variant={triggerVariant}
            className={cn(triggerClassName)}
          />
        }
      >
        {triggerLabel}
      </SheetTrigger>
      <SheetContent
       
      >
        {confirmedPayment ? (
          <>
            <SheetTitle className="sr-only">Platba za rezervaci</SheetTitle>
            <div className="flex min-h-0 flex-1 flex-col">
              <SheetHeader>
                <Eyebrow>Rezervace uložena</Eyebrow>
                <h1 className="text-h2 text-foreground">
                  Zaplať a termín je tvůj
                </h1>
              </SheetHeader>

              <SheetBody>
                <div className="flex flex-col items-center gap-6">
                  <div className="flex w-full items-center justify-between border-b pb-4">
                    <span className="text-sm text-muted-foreground">
                      {paymentChoice === "deposit" ? "Záloha" : "Částka"}
                    </span>
                    <span className="text-lg font-medium tracking-tight">
                      {formatPrice(
                        confirmedPayment.amountCents,
                        selectedService?.currency ?? "CZK"
                      )}
                    </span>
                  </div>

                  <div className="overflow-hidden rounded-2xl ring-1 ring-foreground/10">
                    <Image
                      src={confirmedPayment.qrDataUrl}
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
                      <span className="font-medium text-foreground">
                        {TRAINER_ACCOUNT_DISPLAY}
                      </span>
                      .
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5 rounded-lg bg-muted px-3 py-2 text-center text-xs text-muted-foreground">
                    {confirmedPayment.cashRemainderCents != null && (
                      <p>
                        Zbytek{" "}
                        {formatPrice(
                          confirmedPayment.cashRemainderCents,
                          selectedService?.currency ?? "CZK"
                        )}{" "}
                        doplatíš hotově na místě.
                      </p>
                    )}
                    <p>Termín ti držíme 24 hodin — jakmile platbu uvidíme, potvrdíme ji.</p>
                  </div>
                </div>
              </SheetBody>

              <SheetFooter>
                <Button type="button" size="xl" onClick={handleDonePayment}>
                  Hotovo
                </Button>
              </SheetFooter>
            </div>
          </>
        ) : (
          <>
        <SheetTitle className="sr-only">Nová rezervace</SheetTitle>
        {/* min-h-0 overrides the flex-item default of min-height:auto —
            without it this column grows to fit all the content instead of
            scrolling within the sheet's bounded height. */}
        <div className="flex min-h-0 flex-1 flex-col">
          <SheetHeader>
            <Eyebrow>Nová rezervace</Eyebrow>
            <h1 className="text-h2 text-foreground">
              Vyber termín
            </h1>
          </SheetHeader>

          <SheetBody>
            <div className="flex flex-col gap-6">
              <Field label="Služba">
                {services.length > 1 ? (
                  <Select
                    items={services.map((s) => ({
                      value: s.id,
                      label: `${s.name} · ${s.durationMinutes} min`,
                    }))}
                    value={serviceTypeId}
                    onValueChange={(v) => setServiceTypeId(v ?? "")}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {services.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name} · {s.durationMinutes} min
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="text-sm font-medium text-foreground">
                    {services[0]?.name} · {services[0]?.durationMinutes} min
                  </p>
                )}
              </Field>

              {loadingSlots ? (
                <p className="text-sm text-muted-foreground">Načítám volné termíny…</p>
              ) : daySlots.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Momentálně nejsou žádné volné termíny. Napiš prosím přímo trenérovi.
                </p>
              ) : (
                <SlotPicker
                  days={daySlots}
                  value={selectedSlot?.startsAtISO ?? null}
                  onValueChange={(slot, day) => {
                    setSelectedSlot(slot);
                    setSelectedDay(day);
                  }}
                />
              )}

              <Field label="Zpráva (nepovinné)" htmlFor="booking-sheet-message">
                <Textarea
                  id="booking-sheet-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Chceš k rezervaci něco dodat?"
                />
              </Field>

              {selectedService?.priceCents != null && (
                <Fieldset legend="Platba">
                  <div className="flex flex-col gap-3 rounded-2xl border border-dashed bg-transparent p-4">
                    <span className="text-center text-lg font-semibold tracking-tight text-foreground">
                      {formatPrice(selectedService.priceCents, selectedService.currency)}
                    </span>

                    <ToggleGroup
                      variant="segmented"
                      aria-label="Kolik zaplatit"
                      value={paymentChoice}
                      onValueChange={(next) => setPaymentChoice(next as typeof paymentChoice)}
                      className="w-full"
                    >
                      <ToggleGroupItem value="full" className="flex-1 px-3 py-2">
                        <CreditCard strokeWidth={1.75} />
                        Celou částku
                      </ToggleGroupItem>
                      <ToggleGroupItem value="deposit" className="flex-1 px-3 py-2">
                        <Banknote strokeWidth={1.75} />
                        Zálohu {formatPrice(DEPOSIT_CENTS, selectedService.currency)}
                      </ToggleGroupItem>
                    </ToggleGroup>

                    <p className="text-xs text-muted-foreground">
                      {paymentChoice === "full"
                        ? "Potvrdíš rezervaci platbou celé částky přes QR."
                        : `Zbytek (${formatPrice(
                            Math.max(selectedService.priceCents - DEPOSIT_CENTS, 0),
                            selectedService.currency
                          )}) doplatíš hotově na místě.`}
                    </p>
                  </div>
                </Fieldset>
              )}

              {error && (
                <Alert>
                  {error}
                </Alert>
              )}
            </div>
          </SheetBody>

          <SheetFooter>
            <Button type="button" size="xl" onClick={handleSubmit} disabled={!selectedSlot || isPending}>
              {isPending
                ? "Rezervuji…"
                : selectedSlot
                  ? `Zarezervovat ${selectedDay?.label} ${selectedSlot.timeLabel}${
                      amountDueNow != null
                        ? ` · ${formatPrice(amountDueNow, selectedService!.currency)}`
                        : ""
                    }`
                  : "Vyber termín"}
            </Button>
          </SheetFooter>
        </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
