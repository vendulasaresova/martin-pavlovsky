"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cs } from "date-fns/locale";
import { Banknote, CreditCard } from "lucide-react";

import { getAvailableSlotsForService } from "@/app/actions";
import { createClientBooking } from "@/app/client/actions";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { Eyebrow } from "@/components/ui/eyebrow";
import { useMediaQuery } from "@/hooks/use-media-query";
import { dateKeyLocal } from "@/lib/date";
import { groupSlotsByDay, type DaySlots } from "@/lib/booking-slots";
import { cn } from "@/lib/utils";

function formatPrice(cents: number, currency: string) {
  return `${(cents / 100).toLocaleString("cs-CZ")} ${currency}`;
}

// Stable reference for the "still loading" case — a fresh `[]` literal on
// every render would look "changed" to the seenDaySlots reset check below.
const EMPTY_DAY_SLOTS: DaySlots[] = [];

export function BookingSheet({
  services,
  triggerLabel = "Rezervovat termín",
  triggerClassName,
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
}) {
  const router = useRouter();
  const isDesktop = useMediaQuery("(min-width: 768px)");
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

  const slotsByDateKey = new Map(daySlots.map((d) => [d.dateKey, d]));
  const availableDates = daySlots.map((d) => new Date(`${d.dateKey}T00:00:00`));
  const maxSlots = Math.max(1, ...daySlots.map((d) => d.slots.length));

  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedSlot, setSelectedSlot] = useState<DaySlots["slots"][number] | null>(null);
  const [message, setMessage] = useState("");
  // Cash by default — card checkout isn't wired up yet (no real Stripe
  // account, see .env.local.example), so it'd be dishonest to default to
  // "pay by card" when nothing actually charges the card today.
  const [paymentMethod, setPaymentMethod] = useState<"card" | "cash">("cash");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Re-anchor to the new slot grid's first available day as soon as it
  // loads (adjusting state during render, not via an effect — the previous
  // selection almost certainly doesn't exist in the new grid anymore).
  const [seenDaySlots, setSeenDaySlots] = useState(daySlots);
  if (daySlots !== seenDaySlots) {
    setSeenDaySlots(daySlots);
    setSelectedDate(availableDates[0]);
    setSelectedSlot(null);
  }

  const selectedDay = selectedDate
    ? slotsByDateKey.get(dateKeyLocal(selectedDate))
    : undefined;

  if (services.length === 0) return null;

  function handleSubmit() {
    if (!selectedSlot || !serviceTypeId) return;
    setError(null);
    startTransition(async () => {
      // Payment method isn't its own column anywhere yet (no real Stripe
      // checkout to hang it off), so it rides along as a note the provider
      // sees — same place the free-text message already goes.
      const paymentNote =
        paymentMethod === "card"
          ? "Platba: kartou (zatím na místě, Stripe zapojíme později)"
          : "Platba: hotově na místě";
      const result = await createClientBooking({
        serviceTypeId,
        startsAtISO: selectedSlot.startsAtISO,
        message: [paymentNote, message.trim()].filter(Boolean).join(" — "),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOpen(false);
      setSelectedSlot(null);
      setMessage("");
      router.refresh();
    });
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger
        render={
          <Button
            type="button"
            size="xl"
            className={cn(triggerClassName)}
          />
        }
      >
        {triggerLabel}
      </SheetTrigger>
      <SheetContent
        side={isDesktop ? "right" : "bottom"}
        className="w-full gap-0 p-0"
      >
        <SheetTitle className="sr-only">Nová rezervace</SheetTitle>
        {/* min-h-0 overrides the flex-item default of min-height:auto —
            without it this column grows to fit all the content instead of
            scrolling within the sheet's bounded height. */}
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex shrink-0 flex-col gap-2 border-b py-4 pr-12 pl-6">
            <Eyebrow>Nová rezervace</Eyebrow>
            <h1 className="text-lg font-medium tracking-tight text-foreground">
              Vyber termín
            </h1>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-6">
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-1.5">
                <Label>Služba</Label>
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
              </div>

              {loadingSlots ? (
                <p className="text-sm text-muted-foreground">Načítám volné termíny…</p>
              ) : daySlots.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Momentálně nejsou žádné volné termíny. Napiš prosím přímo trenérovi.
                </p>
              ) : (
                <div className="flex flex-row items-start gap-3 sm:gap-4">
                  <div className="flex flex-col gap-1.5">
                    <Label>Datum</Label>
                    <Calendar
                      mode="single"
                      required
                      locale={cs}
                      selected={selectedDate}
                      onSelect={(date) => {
                        setSelectedDate(date);
                        setSelectedSlot(null);
                      }}
                      startMonth={availableDates[0]}
                      endMonth={availableDates[availableDates.length - 1]}
                      disabled={(date) => !slotsByDateKey.has(dateKeyLocal(date))}
                      className="[--cell-size:--spacing(7)] sm:[--cell-size:--spacing(9)]"
                    />
                  </div>

                  {/* Always beside the calendar, never below it — stacking
                      them on mobile pushed "Čas" past the fold, under the
                      full month grid, so it read as missing entirely unless
                      you scrolled. A narrower column + smaller calendar
                      cells keep both visible together even at ~375px. */}
                  <div className="flex w-20 shrink-0 flex-col gap-1.5 sm:w-28">
                    <Label>Čas</Label>
                    {/* Always maxSlots cells (padded with invisible ones) so
                        switching between a busy day and a quiet one doesn't
                        resize the sheet. Stacked in one column beside the
                        calendar instead of a grid below it. */}
                    <div className="flex flex-col gap-2">
                      {Array.from({ length: maxSlots }, (_, i) => {
                        const slot = selectedDay?.slots[i];
                        if (!slot) {
                          return (
                            <div
                              key={i}
                              aria-hidden="true"
                              className="invisible rounded-full border px-2 py-1.5 text-center text-sm"
                            >
                              00:00
                            </div>
                          );
                        }

                        return (
                          <button
                            key={slot.startsAtISO}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                            className={cn(
                              "cursor-pointer rounded-full border px-2 py-1.5 text-center text-sm transition-colors",
                              slot.startsAtISO === selectedSlot?.startsAtISO
                                ? "border-transparent bg-primary text-primary-foreground"
                                : "border-border hover:bg-muted"
                            )}
                          >
                            {slot.timeLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="booking-sheet-message">Zpráva (nepovinné)</Label>
                <Textarea
                  id="booking-sheet-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Chceš k rezervaci něco dodat?"
                />
              </div>

              {selectedService?.priceCents != null && (
                <div className="flex flex-col gap-1.5">
                  <Label>Cena</Label>
                  <div className="flex flex-col gap-3 rounded-2xl border border-dashed bg-transparent p-4">
                    <span className="text-center text-lg font-semibold tracking-tight text-foreground">
                      {formatPrice(selectedService.priceCents, selectedService.currency)}
                    </span>

                    <div className="flex items-center gap-1 rounded-full bg-background p-1 ring-1 ring-border">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("card")}
                        className={cn(
                          "flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition-colors",
                          paymentMethod === "card"
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <CreditCard className="size-4" strokeWidth={1.75} />
                        Kartou
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("cash")}
                        className={cn(
                          "flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition-colors",
                          paymentMethod === "cash"
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <Banknote className="size-4" strokeWidth={1.75} />
                        Hotově
                      </button>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      {paymentMethod === "card"
                        ? "Přesměruje tě to na platební bránu."
                        : "Zaplatíš hotově přímo na místě."}
                    </p>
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
            <Button type="button" size="xl" onClick={handleSubmit} disabled={!selectedSlot || isPending}>
              {isPending
                ? "Rezervuji…"
                : selectedSlot
                  ? `Zarezervovat ${selectedDay?.label} ${selectedSlot.timeLabel}${
                      selectedService?.priceCents != null
                        ? ` · ${formatPrice(selectedService.priceCents, selectedService.currency)}`
                        : ""
                    }`
                  : "Vyber termín"}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
