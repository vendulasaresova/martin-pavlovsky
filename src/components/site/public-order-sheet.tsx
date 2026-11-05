"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { cs } from "date-fns/locale";

import { createPublicOrder, getAvailableSlotsForService } from "@/app/actions";
import { sendAccessLinkAfterOrder } from "@/app/zalozit-pristup/actions";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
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
import { TRAINER_ACCOUNT_DISPLAY } from "@/lib/payment-qr";
import { dateKeyLocal } from "@/lib/date";
import { cn } from "@/lib/utils";

type DaySlots = {
  dateKey: string;
  label: string;
  slots: { startsAtISO: string; endsAtISO: string; timeLabel: string }[];
};

// "Chceš mít objednávku na očích?" under the order confirmation — sends the
// client-zone access link to the e-mail just used for the order in one
// click, instead of a detour through /zalozit-pristup to retype it. The
// password is then set from that e-mail's link (see sendAccessLinkAfterOrder
// for why it can't be set right here).
function AccessLinkOffer({ email }: { email: string }) {
  const [isPending, startTransition] = useTransition();
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className="flex w-full flex-col gap-1 rounded-xl bg-muted px-4 py-3 text-center text-sm">
        <span className="font-medium text-foreground">Hotovo, odkaz je na cestě.</span>
        <span className="text-muted-foreground">
          Najdeš ho v e-mailu {email}, mrkni případně i do spamu. Už přístup máš?{" "}
          <Link href="/login" className="underline underline-offset-4 hover:text-foreground">
            Přihlas se
          </Link>
          .
        </span>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col items-center gap-3 rounded-xl border px-4 py-4 text-center">
      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium text-foreground">Chceš mít objednávku na očích?</span>
        <span className="text-sm text-muted-foreground">
          Pošlu ti odkaz na nastavení hesla do klientské zóny.
        </span>
      </div>
      <Button
        type="button"
        variant="outline"
        size="xl"
        disabled={isPending}
        className="max-w-full"
        onClick={() =>
          startTransition(async () => {
            await sendAccessLinkAfterOrder(email);
            setSent(true);
          })
        }
      >
        <span className="truncate">{isPending ? "Posílám…" : `Poslat odkaz na ${email}`}</span>
      </Button>
    </div>
  );
}

// Groups a flat slot list the same way BookingWidget's server-rendered
// daySlots already arrive — this component fetches its own, client-side,
// via getAvailableSlotsForService (already generic/exported for exactly
// this), since which service needs slots depends on what's selected here,
// not on anything the host page could know up front.
function groupByDay(slots: { startsAt: string; endsAt: string }[]): DaySlots[] {
  const byDate = new Map<string, DaySlots>();
  for (const s of slots) {
    const d = new Date(s.startsAt);
    const dateKey = dateKeyLocal(d);
    const label = d.toLocaleDateString("cs-CZ", { weekday: "short", day: "numeric", month: "numeric" });
    const timeLabel = d.toLocaleTimeString("cs-CZ", { hour: "2-digit", minute: "2-digit" });
    const entry = byDate.get(dateKey) ?? { dateKey, label, slots: [] };
    entry.slots.push({ startsAtISO: s.startsAt, endsAtISO: s.endsAt, timeLabel });
    byDate.set(dateKey, entry);
  }
  return [...byDate.values()].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
}

function formatPrice(cents: number) {
  return `${(cents / 100).toLocaleString("cs-CZ")} Kč`;
}

export type PublicOrderConfig =
  // Konzultace standalone, Masáž, Osobní trénink — books serviceTypeId's
  // own slot directly.
  | { kind: "direct"; serviceTypeId: string; priceCents: number }
  // Balíček (service_packages-backed) — no slot, order and pay only.
  | { kind: "package"; serviceTypeId: string; units: number; priceCents: number }
  // Nutriční/Tréninkový plán — books a slot on konzultaceServiceTypeId (the
  // plan itself has none of its own), not serviceTypeId.
  | {
      kind: "plan";
      serviceTypeId: string;
      konzultaceServiceTypeId: string;
      priceCents: number;
      // The "Balíček Výživa" card: the 6-konzultace bundle — priceCents is
      // already the bundle price in this case.
      lockedBundle?: boolean;
    };

// One orderable variant of a card ("3 konzultace", "S výživovým omezením").
// A card with several gets a variant select in the sheet; with just one the
// select is skipped.
export type PublicOrderOption = { label: string; config: PublicOrderConfig };

// One sheet for every way a signed-out visitor can now buy something
// directly from the website (Martin, 2026-10) — previously the only public
// CTA was the free úvodní setkání (BookingWidget/rezervace). Finds-or-
// creates the client and prices everything server-side via
// create_public_order (0096 migration); this component only collects
// input and renders the result.
//
// A card's only clickable thing is its "Objednat" button (Martin, 2026-11:
// not every price row). The sheet then goes contact details → variant
// (when the card has more than one, nothing preselected) → the calendar
// when the variant needs a slot (single konzultace/trénink/masáž, or a
// plán's úvodní konzultace; a balíček has none) → the price, always last.
export function PublicOrderSheet({
  trigger,
  title,
  options,
  triggerClassName,
  triggerVariant = "outline",
  triggerSize = "sm",
  prefill,
}: {
  trigger: React.ReactNode;
  title: string;
  options: PublicOrderOption[];
  triggerClassName?: string;
  triggerVariant?: "default" | "outline";
  triggerSize?: "sm" | "xl";
  // Set from /client/objednat for an already-signed-in client ordering
  // something more: name/e-mail/phone are known already (shown read-only,
  // not re-editable — create_public_order finds-or-creates the client by
  // e-mail, and letting it be changed here would attach the order to a
  // different client record instead of this one), and there's no reason to
  // offer AccessLinkOffer at the end since they're already signed in.
  prefill?: { name: string; email: string; phone: string | null };
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const hasChoice = options.length > 1;
  const [open, setOpen] = useState(false);
  const [optionIndex, setOptionIndex] = useState<number | null>(hasChoice ? null : 0);
  // Tagged with the service they were fetched for — switching variant can
  // switch the service (konzultace ↔ balíček, plán ↔ plán s omezením).
  const [slotData, setSlotData] = useState<{ serviceTypeId: string; days: DaySlots[] } | null>(
    null
  );
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [selectedSlot, setSelectedSlot] = useState<DaySlots["slots"][number] | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    qrDataUrl: string | null;
    amountCents: number | null;
    email: string;
  } | null>(null);

  // The calendar's own rendered height, so the time-slot list (desktop:
  // one column beside it) knows exactly where to wrap into a second column
  // instead of growing past it — a plain CSS height doesn't work here,
  // since how many week-rows the calendar needs varies month to month.
  // A callback ref (not useRef + a mount-only useEffect) because the
  // calendar only exists once daySlots has loaded — a plain ref read on
  // mount would just find null and never set up the observer at all.
  // ResizeObserver, not a one-off read, so switching months (which changes
  // that row count) re-measures automatically too. The wrapped div also
  // needs self-start below: it's a grid sibling of the slot list, and
  // without that this element stretches (CSS grid's default align-items:
  // stretch) to match the slot list's own height — which, on the very
  // first render before calendarHeight is known, is still its natural
  // uncapped height. The observer then reports that inflated height back
  // as calendarHeight, over-capping the slot list for every day after.
  const calendarObserverRef = useRef<ResizeObserver | null>(null);
  const [calendarHeight, setCalendarHeight] = useState<number>();
  const calendarWrapRef = useCallback((node: HTMLDivElement | null) => {
    calendarObserverRef.current?.disconnect();
    calendarObserverRef.current = null;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setCalendarHeight(entry.contentRect.height);
    });
    observer.observe(node);
    calendarObserverRef.current = observer;
  }, []);

  const config = optionIndex === null ? null : options[optionIndex].config;
  const needsSlot = config?.kind === "direct" || config?.kind === "plan";
  const slotServiceTypeId =
    config?.kind === "direct"
      ? config.serviceTypeId
      : config?.kind === "plan"
        ? config.konzultaceServiceTypeId
        : null;
  const daySlots =
    slotData && slotData.serviceTypeId === slotServiceTypeId ? slotData.days : null;

  useEffect(() => {
    if (!open || !slotServiceTypeId || slotData?.serviceTypeId === slotServiceTypeId) return;
    let cancelled = false;
    getAvailableSlotsForService(slotServiceTypeId).then((slots) => {
      if (cancelled) return;
      const grouped = groupByDay(slots);
      setSlotData({ serviceTypeId: slotServiceTypeId, days: grouped });
      setSelectedDate(grouped[0] ? new Date(`${grouped[0].dateKey}T00:00:00`) : undefined);
    });
    return () => {
      cancelled = true;
    };
  }, [open, slotServiceTypeId, slotData]);

  function handleOpenChange(next: boolean) {
    if (!next) {
      // Reset on close so reopening doesn't show a stale confirmation.
      setResult(null);
      setError(null);
      setSelectedSlot(null);
      setOptionIndex(hasChoice ? null : 0);
    }
    setOpen(next);
  }

  function selectOption(index: number) {
    setOptionIndex(index);
    setSelectedSlot(null);
    setError(null);
  }

  const availableDates = (daySlots ?? []).map((d) => new Date(`${d.dateKey}T00:00:00`));
  const slotsByDateKey = new Map((daySlots ?? []).map((d) => [d.dateKey, d]));
  const selectedDay = selectedDate ? slotsByDateKey.get(dateKeyLocal(selectedDate)) : undefined;
  const maxSlots = Math.max(6, ...(daySlots ?? []).map((d) => d.slots.length));

  function handleSubmit(formData: FormData) {
    if (!config || (needsSlot && !selectedSlot)) return;
    const email = String(formData.get("email") ?? "");
    setError(null);
    startTransition(async () => {
      const res = await createPublicOrder({
        name: String(formData.get("name") ?? ""),
        email,
        phone: String(formData.get("phone") ?? ""),
        serviceTypeId: config.serviceTypeId,
        units: config.kind === "package" ? config.units : null,
        bundle: config.kind === "plan" && !!config.lockedBundle,
        startsAtISO: needsSlot ? (selectedSlot?.startsAtISO ?? null) : null,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setResult({ qrDataUrl: res.qrDataUrl, amountCents: res.amountCents ?? null, email });
    });
  }

  const submitLabel = isPending
    ? "Odesílám…"
    : !config
      ? "Nejdřív vyber variantu"
      : needsSlot && !selectedSlot
        ? "Nejdřív vyber termín"
        : "Objednat";

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger
        render={
          <Button
            type="button"
            variant={triggerVariant}
            size={triggerSize}
            className={cn(triggerClassName)}
          />
        }
      >
        {trigger}
      </SheetTrigger>
      <SheetContent side={isDesktop ? "right" : "bottom"} className="w-full gap-0 p-0">
        {result ? (
          <>
            <SheetTitle className="sr-only">Objednávka uložena</SheetTitle>
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex shrink-0 flex-col gap-2 border-b py-4 pr-12 pl-6">
                <Eyebrow>Objednávka uložena</Eyebrow>
                <h1 className="text-lg font-medium tracking-tight text-foreground">
                  {result.amountCents === null ? "Vidíme se" : "Zaplať a je to tvoje"}
                </h1>
              </div>
              <div className="flex-1 overflow-y-auto px-6 py-6">
                <div className="flex flex-col items-center gap-6">
                  {result.amountCents === null || !result.qrDataUrl ? (
                    <p className="text-center text-sm text-muted-foreground">
                      Tohle už máš zaplacené z dřívějška, není potřeba platit znovu.
                      Ozveme se e-mailem s potvrzením.
                    </p>
                  ) : (
                    <>
                      <div className="flex w-full items-center justify-between border-b pb-4">
                        <span className="text-sm text-muted-foreground">Částka</span>
                        <span className="text-lg font-medium tracking-tight">
                          {formatPrice(result.amountCents)}
                        </span>
                      </div>
                      <div className="overflow-hidden rounded-2xl ring-1 ring-foreground/10">
                        <Image
                          src={result.qrDataUrl}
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
                        Jakmile platbu uvidím, objednávku potvrdím.
                      </p>
                    </>
                  )}
                  {!prefill && <AccessLinkOffer email={result.email} />}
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
            <SheetTitle className="sr-only">{title}</SheetTitle>
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex shrink-0 flex-col gap-2 border-b py-4 pr-12 pl-6">
                <Eyebrow>Nová objednávka</Eyebrow>
                <h1 className="text-lg font-medium tracking-tight text-foreground">{title}</h1>
              </div>

              <form
                action={handleSubmit}
                data-clarity-mask="true"
                className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-6"
              >
                <div className="flex flex-col gap-6">
                  {prefill ? (
                    <>
                      <input type="hidden" name="name" value={prefill.name} />
                      <input type="hidden" name="email" value={prefill.email} />
                      <input type="hidden" name="phone" value={prefill.phone ?? ""} />
                      <p className="text-sm text-muted-foreground">
                        Objednáváš jako{" "}
                        <span className="font-medium text-foreground">{prefill.name}</span> (
                        {prefill.email}).
                      </p>
                    </>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor="order-name">Jméno</Label>
                        <Input id="order-name" name="name" autoComplete="name" required />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor="order-email">E-mail</Label>
                        <Input id="order-email" name="email" type="email" autoComplete="email" required />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor="order-phone">Telefon (nepovinné)</Label>
                        <Input id="order-phone" name="phone" type="tel" autoComplete="tel" />
                      </div>
                    </div>
                  )}

                  {hasChoice && (
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="order-variant">Varianta</Label>
                      <Select
                        items={options.map((option, i) => ({ value: String(i), label: option.label }))}
                        value={optionIndex === null ? null : String(optionIndex)}
                        onValueChange={(v) => v != null && selectOption(Number(v))}
                      >
                        <SelectTrigger id="order-variant" className="w-full">
                          <SelectValue placeholder="Vyber variantu" />
                        </SelectTrigger>
                        <SelectContent>
                          {options.map((option, i) => (
                            <SelectItem key={option.label} value={String(i)}>
                              <span className="flex w-full items-baseline justify-between gap-4">
                                <span>{option.label}</span>
                                <span className="text-muted-foreground tabular-nums">
                                  {formatPrice(option.config.priceCents)}
                                </span>
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {needsSlot && (
                    <div className="flex flex-col gap-1.5">
                      <Label>{config?.kind === "plan" ? "Termín úvodní konzultace" : "Termín"}</Label>
                      {daySlots === null ? (
                        <p className="text-sm text-muted-foreground">Načítám volné termíny…</p>
                      ) : daySlots.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          Momentálně nemám na webu volné termíny. Napiš mi prosím na e-mail nebo na
                          WhatsApp.
                        </p>
                      ) : (
                        <div className="@container">
                          <div className="grid gap-4 @md:grid-cols-[auto_auto]">
                            <div ref={calendarWrapRef} className="w-fit self-start">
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
                                className="[--cell-size:--spacing(9)]"
                              />
                            </div>
                            {/* Fixed button size at every count — the old
                                single @md:grid-cols-1 column let a day with
                                just one slot stretch that one button to the
                                calendar's full height (CSS grid's default
                                align-items: stretch, with nothing else in
                                that row to share the space with). A plain
                                CSS multi-column list sidesteps that: each
                                button keeps its own natural height, and
                                once a day has more slots than fit in one
                                column — exactly as tall as the calendar,
                                measured via calendarWrapRef/ResizeObserver
                                above (a plain CSS height can't track that:
                                it varies with how many week-rows the open
                                month needs) — column-fill: auto spills the
                                rest into a second column instead of growing
                                the first one past the calendar. */}
                            <div
                              style={
                                calendarHeight
                                  ? ({ "--calendar-height": `${calendarHeight}px` } as React.CSSProperties)
                                  : undefined
                              }
                              className="grid grid-cols-3 gap-2 @md:block @md:w-60 @md:columns-2 @md:h-[var(--calendar-height)] @md:gap-x-2 @md:[column-fill:_auto]">
                              {Array.from({ length: maxSlots }, (_, i) => {
                                const slot = selectedDay?.slots[i];
                                if (!slot) return null;
                                return (
                                  <button
                                    key={slot.startsAtISO}
                                    type="button"
                                    onClick={() => setSelectedSlot(slot)}
                                    className={cn(
                                      "h-9 shrink-0 cursor-pointer rounded-full border px-2 text-center text-sm transition-colors @md:mb-1 @md:w-28 @md:break-inside-avoid-column",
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
                    </div>
                  )}

                  <div className="flex flex-col gap-3">
                    {config && (
                      <div className="flex items-center justify-between rounded-xl border border-dashed p-3">
                        <span className="text-sm text-muted-foreground">Celkem</span>
                        <span className="font-medium tracking-tight">
                          {formatPrice(config.priceCents)}
                        </span>
                      </div>
                    )}

                    {error && (
                      <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                        {error}
                      </p>
                    )}

                    <Button
                      type="submit"
                      size="xl"
                      disabled={isPending || !config || (needsSlot && !selectedSlot)}
                      className="mt-1"
                    >
                      {submitLabel}
                    </Button>
                  </div>
                </div>
              </form>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
