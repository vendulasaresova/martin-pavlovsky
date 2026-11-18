"use client";

import { useEffect, useState, useTransition } from "react";

import { createPublicOrder, getAvailableSlotsForService } from "@/app/actions";
import { sendAccessLinkAfterOrder } from "@/app/zalozit-pristup/actions";
import { Button } from "@/design-system/atoms/button";
import { Input } from "@/design-system/atoms/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/design-system/molecules/select";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetForm, SheetHeader, SheetTitle, SheetTrigger } from "@/design-system/organisms/sheet";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { TRAINER_ACCOUNT_DISPLAY } from "@/lib/payment-qr";
import { cn } from "@/lib/utils";
import { Field, Fieldset } from "@/design-system/molecules/field";
import { Alert } from "@/design-system/molecules/alert";
import { groupSlotsByDay, type BookingSlot, type DaySlots } from "@/lib/booking-slots";
import { SlotPicker } from "@/design-system/organisms/slot-picker";
import { formatPrice } from "@/lib/price";
import { INTAKE_LEAD_HOURS } from "@/lib/constants";
import { TextLink } from "@/design-system/atoms/text-link";
import { Price } from "@/design-system/atoms/price";
import { PaymentQr } from "@/design-system/organisms/payment-qr";
import { PriceSummary } from "@/design-system/molecules/price-summary";

// "Chceš mít objednávku na očích?" under the order confirmation — sends the
// client-zone access link to the e-mail just used for the order in one
// click, instead of a detour through /zalozit-pristup to retype it. The
// password is then set from that e-mail's link (see sendAccessLinkAfterOrder
// for why it can't be set right here).
// `intake`: a nutrition plan was ordered, so the access link's real point is
// the vstupní dotazník that has to be filled in before the úvodní konzultace.
function AccessLinkOffer({ email, intake = false }: { email: string; intake?: boolean }) {
  const [isPending, startTransition] = useTransition();
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className="flex w-full flex-col gap-1 rounded-box bg-muted px-4 py-3 text-center text-sm">
        <span className="font-medium text-foreground">Hotovo, odkaz je na cestě.</span>
        <span className="text-muted-foreground">
          Najdeš ho v e-mailu {email}, mrkni případně i do spamu.
          {intake && " Po nastavení hesla tě v klientské zóně čeká vstupní anamnéza."} Už přístup máš?{" "}
          <TextLink href="/login">
            Přihlas se
          </TextLink>
          .
        </span>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col items-center gap-3 rounded-box border px-4 py-4 text-center">
      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium text-foreground">
          {intake ? "Další krok: vstupní anamnéza" : "Chceš mít objednávku na očích?"}
        </span>
        <span className="text-sm text-muted-foreground">
          {intake
            ? "Pošlu ti odkaz do klientské zóny, kde v klidu vyplníš vstupní anamnézu, krátký dotazník o tvém zdraví a návycích. Stačí, když ji budu mít nejpozději 24 hodin před úvodní konzultací."
            : "Pošlu ti odkaz na nastavení hesla do klientské zóny."}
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
      // Nutrition plans (incl. Balíček Výživa): the vstupní dotazník comes
      // before the úvodní konzultace, so its slots start INTAKE_LEAD_HOURS
      // out and the sheet says so (buildPublicOrderMap sets it).
      requiresIntake?: boolean;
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
  defaultOption,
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
  // Variant preselected when the sheet opens (and after it's reset), e.g.
  // the massage tile that was clicked; the client can still change it.
  // Without it, a sheet with several variants starts with none chosen.
  defaultOption?: number;
}) {
  const hasChoice = options.length > 1;
  const initialOption = defaultOption ?? (hasChoice ? null : 0);
  const [open, setOpen] = useState(false);
  const [optionIndex, setOptionIndex] = useState<number | null>(initialOption);
  // Tagged with the service they were fetched for — switching variant can
  // switch the service (konzultace ↔ balíček, plán ↔ plán s omezením).
  const [slotData, setSlotData] = useState<{ key: string; days: DaySlots[] } | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<BookingSlot | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    qrDataUrl: string | null;
    amountCents: number | null;
    email: string;
    intake: boolean;
  } | null>(null);

  const config = optionIndex === null ? null : options[optionIndex].config;
  const needsSlot = config?.kind === "direct" || config?.kind === "plan";
  const slotServiceTypeId =
    config?.kind === "direct"
      ? config.serviceTypeId
      : config?.kind === "plan"
        ? config.konzultaceServiceTypeId
        : null;
  const intake = config?.kind === "plan" && !!config.requiresIntake;
  // The same konzultace service can be shown with and without the intake
  // lead time, so both make up the cache key.
  const slotKey = slotServiceTypeId ? `${slotServiceTypeId}:${intake}` : null;
  const daySlots = slotData && slotData.key === slotKey ? slotData.days : null;

  useEffect(() => {
    if (!open || !slotServiceTypeId || !slotKey || slotData?.key === slotKey) return;
    let cancelled = false;
    getAvailableSlotsForService(slotServiceTypeId).then((slots) => {
      if (cancelled) return;
      const earliest = intake ? Date.now() + INTAKE_LEAD_HOURS * 60 * 60 * 1000 : 0;
      const grouped = groupSlotsByDay(
        slots
          .map((slot) => ({ startsAt: new Date(slot.startsAt), endsAt: new Date(slot.endsAt) }))
          .filter((slot) => slot.startsAt.getTime() >= earliest)
      );
      setSlotData({ key: slotKey, days: grouped });
    });
    return () => {
      cancelled = true;
    };
  }, [open, slotServiceTypeId, slotKey, intake, slotData]);

  function handleOpenChange(next: boolean) {
    if (!next) {
      // Reset on close so reopening doesn't show a stale confirmation.
      setResult(null);
      setError(null);
      setSelectedSlot(null);
      setOptionIndex(initialOption);
    }
    setOpen(next);
  }

  function selectOption(index: number) {
    setOptionIndex(index);
    setSelectedSlot(null);
    setError(null);
  }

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
      setResult({ qrDataUrl: res.qrDataUrl, amountCents: res.amountCents ?? null, email, intake });
    });
  }

  const slotContent =
    daySlots === null ? (
      <p className="text-sm text-muted-foreground">Načítám volné termíny…</p>
    ) : daySlots.length === 0 ? (
      <p className="text-sm text-muted-foreground">
        Momentálně nemám na webu volné termíny. Napiš mi prosím na e-mail nebo na
        WhatsApp.
      </p>
    ) : (
      <SlotPicker
        days={daySlots}
        value={selectedSlot?.startsAtISO ?? null}
        onValueChange={setSelectedSlot}
      />
    );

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
      <SheetContent>
        {result ? (
          <>
            <SheetTitle className="sr-only">Objednávka uložena</SheetTitle>
            <div className="flex min-h-0 flex-1 flex-col">
              <SheetHeader>
                <Eyebrow>Objednávka uložena</Eyebrow>
                <h1 className="text-h2 text-foreground">
                  {result.amountCents === null ? "Vidíme se" : "Zaplať a je to tvoje"}
                </h1>
              </SheetHeader>
              <SheetBody>
                <div className="flex flex-col items-center gap-6">
                  {result.amountCents === null || !result.qrDataUrl ? (
                    <p className="text-center text-sm text-muted-foreground">
                      Tohle už máš zaplacené z dřívějška, není potřeba platit znovu.
                      Ozveme se e-mailem s potvrzením.
                    </p>
                  ) : (
                    <>
                      <PaymentQr
                        qrDataUrl={result.qrDataUrl}
                        amount={formatPrice(result.amountCents)}
                        account={TRAINER_ACCOUNT_DISPLAY}
                        note="Jakmile platbu uvidím, objednávku potvrdím."
                      />
                    </>
                  )}
                  {!prefill && <AccessLinkOffer email={result.email} intake={result.intake} />}
                  {prefill && result.intake && (
                    <Alert variant="info" title="Dobré vědět">
                      Vstupní anamnézu v klidu vyplníš v klientské zóně. Stačí, když ji budu mít nejpozději
                      24 hodin před úvodní konzultací.
                    </Alert>
                  )}
                </div>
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
            <SheetTitle className="sr-only">{title}</SheetTitle>
            <div className="flex min-h-0 flex-1 flex-col">
              <SheetHeader>
                <Eyebrow>Nová objednávka</Eyebrow>
                <h1 className="text-h2 text-foreground">{title}</h1>
              </SheetHeader>

              <SheetForm action={handleSubmit} data-clarity-mask="true">
                <SheetBody className="flex flex-col gap-6">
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
                      <Field label="Jméno" htmlFor="order-name">
                        <Input id="order-name" name="name" autoComplete="name" required />
                      </Field>
                      <Field label="E-mail" htmlFor="order-email">
                        <Input id="order-email" name="email" type="email" autoComplete="email" required />
                      </Field>
                      <Field label="Telefon (nepovinné)" htmlFor="order-phone">
                        <Input id="order-phone" name="phone" type="tel" autoComplete="tel" />
                      </Field>
                    </div>
                  )}

                  {hasChoice && (
                    <Field label="Varianta" htmlFor="order-variant">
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
                                <Price className="text-muted-foreground">
                                  {formatPrice(option.config.priceCents)}
                                </Price>
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  )}

                  {/* No "Termín" heading — SlotPicker's own Datum / Čas legends say
                      it. A plán keeps one: its slot is the úvodní konzultace. */}
                  {needsSlot &&
                    (config?.kind === "plan" ? (
                      <Fieldset legend="Termín úvodní konzultace">
                        {slotContent}
                        {intake && (
                          <Alert variant="info" title="Dobré vědět">
                            {prefill
                              ? "Vstupní anamnézu v klidu vyplníš v klientské zóně."
                              : "Po objednávce si založíš přístup do klientské zóny a v klidu tam vyplníš vstupní anamnézu."}{" "}
                            Stačí, když ji budu mít nejpozději 24 hodin před úvodní konzultací.
                          </Alert>
                        )}
                      </Fieldset>
                    ) : (
                      slotContent
                    ))}

                  <div className="flex flex-col gap-3">
                    {config && (
                      <PriceSummary price={formatPrice(config.priceCents)} caption="Celkem k zaplacení" />
                    )}

                    {error && (
                      <Alert>
                        {error}
                      </Alert>
                    )}
                  </div>
                </SheetBody>
                <SheetFooter>
                  <Button
                    type="submit"
                    size="xl"
                    disabled={isPending || !config || (needsSlot && !selectedSlot)}
                  >
                    {submitLabel}
                  </Button>
                </SheetFooter>
              </SheetForm>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
