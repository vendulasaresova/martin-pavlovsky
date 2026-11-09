"use client";

import { useRef, useState } from "react";

import { createPublicBooking } from "@/app/actions";
import { Button } from "@/design-system/atoms/button";
import { Input } from "@/design-system/atoms/input";
import { Textarea } from "@/design-system/atoms/textarea";
import { track } from "@/lib/analytics";
import type { BookingSlot, DaySlots } from "@/lib/booking-slots";
import { SlotPicker } from "@/design-system/organisms/slot-picker";
import { Field } from "@/design-system/molecules/field";
import { Alert } from "@/design-system/molecules/alert";
import { Card } from "@/design-system/molecules/card";

export type { DaySlots } from "@/lib/booking-slots";

export function BookingWidget({
  daySlots,
  serviceTypeId,
}: {
  daySlots: DaySlots[];
  serviceTypeId: string;
}) {
  const [selectedSlot, setSelectedSlot] = useState<BookingSlot | null>(null);
  const [selectedDay, setSelectedDay] = useState<DaySlots | null>(null);
  const [status, setStatus] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [errorMessage, setErrorMessage] = useState("");
  // booking_start fires once per widget, on the first real interaction —
  // the funnel step between "saw the booking page" and "picked a slot".
  const startedRef = useRef(false);
  function markStarted() {
    if (startedRef.current) return;
    startedRef.current = true;
    track("booking_start", { service_type_id: serviceTypeId });
  }

  async function handleSubmit(formData: FormData) {
    if (!selectedSlot) return;
    setStatus("submitting");

    const result = await createPublicBooking({
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      message: String(formData.get("message") ?? ""),
      startsAtISO: selectedSlot.startsAtISO,
      serviceTypeId,
    });

    if (result.ok) {
      track("booking_submit", { service_type_id: serviceTypeId });
      setStatus("success");
    } else {
      track("booking_error", {
        service_type_id: serviceTypeId,
        error: result.error,
      });
      setStatus("error");
      setErrorMessage(result.error);
    }
  }

  if (status === "success") {
    return (
      <Card className="items-center gap-2 p-8 text-center">
        <p className="text-h2">Díky, termín je rezervovaný.</p>
        <p className="text-sm text-muted-foreground">
          Potvrzení a detaily ti přijdou na e-mail.
        </p>
      </Card>
    );
  }

  if (daySlots.length === 0) {
    return (
      <Card className="p-8 text-center text-muted-foreground">
        <p>
          Momentálně nemám na webu volné termíny. Napiš mi prosím na e-mail
          nebo na WhatsApp.
        </p>
      </Card>
    );
  }

  return (
    <Card className="@container gap-5 p-6 text-left @2xl:p-8">
      <div className="grid gap-6 @2xl:grid-cols-[auto_1fr] @2xl:items-start">
        <SlotPicker
          days={daySlots}
          value={selectedSlot?.startsAtISO ?? null}
          onDateChange={markStarted}
          onValueChange={(slot, day) => {
            if (slot) {
              markStarted();
              track("booking_slot_select", { service_type_id: serviceTypeId });
            }
            setSelectedSlot(slot);
            setSelectedDay(day);
          }}
        />

        <form
          action={handleSubmit}
          data-clarity-mask="true"
          className="flex flex-col gap-3 self-stretch"
        >
          <Field label="Jméno" htmlFor="booking-name">
            <Input id="booking-name" name="name" required />
          </Field>
          <Field label="E-mail" htmlFor="booking-email">
            <Input id="booking-email" name="email" type="email" required />
          </Field>
          <Field label="Telefon (nepovinné)" htmlFor="booking-phone">
            <Input id="booking-phone" name="phone" type="tel" />
          </Field>
          <Field label="Zpráva (nepovinné)" htmlFor="booking-message" className="min-h-0 flex-1">
            <Textarea
              id="booking-message"
              name="message"
              placeholder="Co bys chtěl/a řešit…"
              className="flex-1 resize-none"
            />
          </Field>

          {status === "error" && (
            <Alert>
              {errorMessage}
            </Alert>
          )}

          <Button
            type="submit"
            disabled={status === "submitting" || !selectedSlot}
            className="mt-1 h-10 px-6"
          >
            {status === "submitting"
              ? "Odesílám…"
              : selectedSlot
                ? `Zarezervovat ${selectedDay?.label} ${selectedSlot.timeLabel}`
                : "Nejdřív vyber termín"}
          </Button>
        </form>
      </div>
    </Card>
  );
}
