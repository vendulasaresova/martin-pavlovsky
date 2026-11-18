"use client";

import { useEffect, useState, useTransition } from "react";

import { getAvailableSlotsForService } from "@/app/actions";
import { redeemGiftVoucher } from "@/app/(marketing)/poukaz/actions";
import { Button } from "@/design-system/atoms/button";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { Input } from "@/design-system/atoms/input";
import { TextLink } from "@/design-system/atoms/text-link";
import { Alert } from "@/design-system/molecules/alert";
import { Field, Fieldset } from "@/design-system/molecules/field";
import { SlotPicker } from "@/design-system/organisms/slot-picker";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetForm,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/design-system/organisms/sheet";
import { groupSlotsByDay, type BookingSlot, type DaySlots } from "@/lib/booking-slots";
import { INTAKE_LEAD_HOURS } from "@/lib/constants";
import { formatCzechDayMonth, formatCzechTime } from "@/lib/date";

// Using a voucher: contact details and a free slot (the service's own, or
// a plan's úvodní konzultace), booked as already paid.
export function GiftVoucherRedeemSheet({
  code,
  serviceName,
  slotServiceTypeId,
  isPlan,
  intake,
}: {
  code: string;
  serviceName: string;
  slotServiceTypeId: string;
  isPlan: boolean;
  // A nutrition plan: the vstupní anamnéza comes first, so slots start
  // INTAKE_LEAD_HOURS out.
  intake: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState<DaySlots[] | null>(null);
  const [slot, setSlot] = useState<BookingSlot | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [booked, setBooked] = useState<Date | null>(null);

  useEffect(() => {
    if (!open || days) return;
    let cancelled = false;
    getAvailableSlotsForService(slotServiceTypeId).then((slots) => {
      if (cancelled) return;
      const earliest = intake ? Date.now() + INTAKE_LEAD_HOURS * 60 * 60 * 1000 : 0;
      setDays(
        groupSlotsByDay(
          slots
            .map((s) => ({ startsAt: new Date(s.startsAt), endsAt: new Date(s.endsAt) }))
            .filter((s) => s.startsAt.getTime() >= earliest)
        )
      );
    });
    return () => {
      cancelled = true;
    };
  }, [open, days, slotServiceTypeId, intake]);

  function handleSubmit(formData: FormData) {
    if (!slot) return;
    setError(null);
    startTransition(async () => {
      const res = await redeemGiftVoucher({
        code,
        name: String(formData.get("name") ?? ""),
        email: String(formData.get("email") ?? ""),
        phone: String(formData.get("phone") ?? ""),
        startsAtISO: slot.startsAtISO,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setBooked(new Date(slot.startsAtISO));
    });
  }

  const slotContent =
    days === null ? (
      <p className="text-sm text-muted-foreground">Načítám volné termíny…</p>
    ) : days.length === 0 ? (
      <p className="text-sm text-muted-foreground">
        Momentálně nemám na webu volné termíny. Napiš mi prosím a domluvíme se.
      </p>
    ) : (
      <SlotPicker days={days} value={slot?.startsAtISO ?? null} onValueChange={setSlot} />
    );

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        // A redeemed voucher reloads the page so it shows as used.
        if (!next && booked) window.location.reload();
        setOpen(next);
      }}
    >
      <SheetTrigger render={<Button type="button" size="xl" />}>Uplatnit poukaz</SheetTrigger>
      <SheetContent>
        {booked ? (
          <>
            <SheetTitle className="sr-only">Poukaz uplatněn</SheetTitle>
            <div className="flex min-h-0 flex-1 flex-col">
              <SheetHeader>
                <Eyebrow>Poukaz uplatněn</Eyebrow>
                <h1 className="text-h2 text-foreground">Vidíme se</h1>
              </SheetHeader>
              <SheetBody>
                <p className="text-sm text-muted-foreground">
                  {isPlan ? "Úvodní konzultace" : serviceName}: {formatCzechDayMonth(booked)} v {formatCzechTime(booked)}.
                  Je zaplacená poukazem, nic dalšího neplatíš.
                  {intake && (
                    <>
                      {" "}Nejpozději 24 hodin před ní vyplň v klientské zóně vstupní anamnézu.{" "}
                      <TextLink href="/zalozit-pristup">Založit přístup</TextLink>
                    </>
                  )}
                </p>
              </SheetBody>
              <SheetFooter>
                <Button type="button" size="xl" onClick={() => window.location.reload()}>
                  Hotovo
                </Button>
              </SheetFooter>
            </div>
          </>
        ) : (
          <>
            <SheetTitle className="sr-only">Uplatnit poukaz</SheetTitle>
            <div className="flex min-h-0 flex-1 flex-col">
              <SheetHeader>
                <Eyebrow>Poukaz {code}</Eyebrow>
                <h1 className="text-h2 text-foreground">{serviceName}</h1>
              </SheetHeader>
              <SheetForm action={handleSubmit} data-clarity-mask="true">
                <SheetBody className="flex flex-col gap-6">
                  <div className="flex flex-col gap-3">
                    <Field label="Jméno" htmlFor="redeem-name">
                      <Input id="redeem-name" name="name" autoComplete="name" required />
                    </Field>
                    <Field label="E-mail" htmlFor="redeem-email">
                      <Input id="redeem-email" name="email" type="email" autoComplete="email" required />
                    </Field>
                    <Field label="Telefon (nepovinné)" htmlFor="redeem-phone">
                      <Input id="redeem-phone" name="phone" type="tel" autoComplete="tel" />
                    </Field>
                  </div>
                  {isPlan ? <Fieldset legend="Termín úvodní konzultace">{slotContent}</Fieldset> : slotContent}
                  {error && <Alert>{error}</Alert>}
                </SheetBody>
                <SheetFooter>
                  <Button type="submit" size="xl" disabled={isPending || !slot}>
                    {isPending ? "Odesílám…" : slot ? "Rezervovat termín" : "Nejdřív vyber termín"}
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
