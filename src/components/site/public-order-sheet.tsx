"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { cs } from "date-fns/locale";

import { createPublicOrder, getAvailableSlotsForService } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
      // Only set for Nutriční plán (not Tréninkový) — lets the visitor swap
      // to the 6-konzultace "Balíček Výživa" price instead of plán + 1.
      bundlePriceCents?: number;
      // The "Balíček Výživa" card itself: always the bundle, no toggle —
      // priceCents is already the bundle price in this case.
      lockedBundle?: boolean;
    };

// One sheet for every way a signed-out visitor can now buy something
// directly from the website (Martin, 2026-10) — previously the only public
// CTA was the free úvodní setkání (BookingWidget/rezervace). Finds-or-
// creates the client and prices everything server-side via
// create_public_order (0096 migration); this component only collects
// input and renders the result.
export function PublicOrderSheet({
  trigger,
  title,
  config,
  triggerClassName,
  triggerVariant = "outline",
  triggerSize = "sm",
}: {
  trigger: React.ReactNode;
  title: string;
  config: PublicOrderConfig;
  triggerClassName?: string;
  // "default" (filled) for a card's main CTA, the "outline"/"sm" default
  // for a small inline Variants row trigger.
  triggerVariant?: "default" | "outline";
  triggerSize?: "sm" | "xl";
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [open, setOpen] = useState(false);
  const [bundle, setBundle] = useState(config.kind === "plan" && !!config.lockedBundle);
  const [daySlots, setDaySlots] = useState<DaySlots[] | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [selectedSlot, setSelectedSlot] = useState<DaySlots["slots"][number] | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    qrDataUrl: string | null;
    amountCents: number | null;
    email: string;
  } | null>(null);

  const needsSlot = config.kind === "direct" || config.kind === "plan";
  const slotServiceTypeId =
    config.kind === "direct"
      ? config.serviceTypeId
      : config.kind === "plan"
        ? config.konzultaceServiceTypeId
        : null;

  useEffect(() => {
    if (!open || !needsSlot || !slotServiceTypeId || daySlots !== null) return;
    getAvailableSlotsForService(slotServiceTypeId).then((slots) => {
      const grouped = groupByDay(slots);
      setDaySlots(grouped);
      setSelectedDate(grouped[0] ? new Date(`${grouped[0].dateKey}T00:00:00`) : undefined);
    });
  }, [open, needsSlot, slotServiceTypeId, daySlots]);

  function handleOpenChange(next: boolean) {
    if (!next) {
      // Reset on close so reopening doesn't show a stale confirmation.
      setResult(null);
      setError(null);
      setSelectedSlot(null);
      setBundle(config.kind === "plan" && !!config.lockedBundle);
    }
    setOpen(next);
  }

  const availableDates = (daySlots ?? []).map((d) => new Date(`${d.dateKey}T00:00:00`));
  const slotsByDateKey = new Map((daySlots ?? []).map((d) => [d.dateKey, d]));
  const selectedDay = selectedDate ? slotsByDateKey.get(dateKeyLocal(selectedDate)) : undefined;
  const maxSlots = Math.max(6, ...(daySlots ?? []).map((d) => d.slots.length));

  const priceCents =
    config.kind === "plan" && bundle && config.bundlePriceCents != null
      ? config.bundlePriceCents
      : config.priceCents;

  function handleSubmit(formData: FormData) {
    if (needsSlot && !selectedSlot) return;
    const email = String(formData.get("email") ?? "");
    setError(null);
    startTransition(async () => {
      const res = await createPublicOrder({
        name: String(formData.get("name") ?? ""),
        email,
        phone: String(formData.get("phone") ?? ""),
        serviceTypeId: config.serviceTypeId,
        units: config.kind === "package" ? config.units : null,
        bundle: config.kind === "plan" && bundle,
        startsAtISO: needsSlot ? (selectedSlot?.startsAtISO ?? null) : null,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setResult({ qrDataUrl: res.qrDataUrl, amountCents: res.amountCents ?? null, email });
    });
  }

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
                  <Link
                    href={`/zalozit-pristup?email=${encodeURIComponent(result.email)}`}
                    className="text-center text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
                  >
                    Chceš mít objednávku na očích? Založ si přístup do klientské zóny.
                  </Link>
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

              <div className="flex-1 overflow-y-auto px-6 py-6">
                <div className="flex flex-col gap-6">
                  {config.kind === "plan" && config.bundlePriceCents != null && (
                    <div className="flex flex-col gap-1.5">
                      <Label>Varianta</Label>
                      <div role="radiogroup" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <button
                          type="button"
                          role="radio"
                          aria-checked={!bundle}
                          onClick={() => setBundle(false)}
                          className={cn(
                            "rounded-xl border px-3 py-2.5 text-left text-sm transition-colors",
                            !bundle ? "border-foreground bg-muted" : "border-input hover:bg-muted/50"
                          )}
                        >
                          <span className="block font-medium">Jen plán</span>
                          <span className="text-muted-foreground">
                            {formatPrice(config.priceCents)} + 1 konzultace
                          </span>
                        </button>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={bundle}
                          onClick={() => setBundle(true)}
                          className={cn(
                            "rounded-xl border px-3 py-2.5 text-left text-sm transition-colors",
                            bundle ? "border-foreground bg-muted" : "border-input hover:bg-muted/50"
                          )}
                        >
                          <span className="block font-medium">Balíček Výživa</span>
                          <span className="text-muted-foreground">
                            {formatPrice(config.bundlePriceCents)} · 6 konzultací
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {needsSlot && (
                    <div className="flex flex-col gap-1.5">
                      <Label>{config.kind === "plan" ? "Termín úvodní konzultace" : "Termín"}</Label>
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
                            <div className="grid grid-cols-3 gap-2 @md:w-28 @md:grid-cols-1">
                              {Array.from({ length: maxSlots }, (_, i) => {
                                const slot = selectedDay?.slots[i];
                                if (!slot) return null;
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
                    </div>
                  )}

                  <form action={handleSubmit} data-clarity-mask="true" className="flex flex-col gap-3">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="order-name">Jméno</Label>
                      <Input id="order-name" name="name" required />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="order-email">E-mail</Label>
                      <Input id="order-email" name="email" type="email" required />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="order-phone">Telefon (nepovinné)</Label>
                      <Input id="order-phone" name="phone" type="tel" />
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-dashed p-3">
                      <span className="text-sm text-muted-foreground">Celkem</span>
                      <span className="font-medium tracking-tight">{formatPrice(priceCents)}</span>
                    </div>

                    {error && (
                      <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                        {error}
                      </p>
                    )}

                    <Button
                      type="submit"
                      size="xl"
                      disabled={isPending || (needsSlot && !selectedSlot)}
                      className="mt-1"
                    >
                      {isPending
                        ? "Odesílám…"
                        : needsSlot && !selectedSlot
                          ? "Nejdřív vyber termín"
                          : "Objednat"}
                    </Button>
                  </form>
                </div>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
