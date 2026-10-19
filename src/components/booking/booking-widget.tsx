"use client";

import { useRef, useState } from "react";
import { cs } from "date-fns/locale";

import { createPublicBooking } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { track } from "@/lib/analytics";
import { dateKeyLocal } from "@/lib/date";
import { cn } from "@/lib/utils";

export type DaySlots = {
  dateKey: string;
  label: string;
  slots: { startsAtISO: string; endsAtISO: string; timeLabel: string }[];
};

export function BookingWidget({
  daySlots,
  serviceTypeId,
}: {
  daySlots: DaySlots[];
  serviceTypeId: string;
}) {
  const slotsByDateKey = new Map(daySlots.map((d) => [d.dateKey, d]));
  const availableDates = daySlots.map(
    (d) => new Date(`${d.dateKey}T00:00:00`)
  );

  // At least 2 rows (3 cols × 2) of slot cells by default, even on a day
  // with only a couple of openings, so the widget doesn't visibly shrink
  // depending on which day happens to be selected.
  const maxSlots = Math.max(6, ...daySlots.map((d) => d.slots.length));

  // undefined when daySlots is empty (e.g. a category with no tagged
  // blocks) — the empty-state return below handles that render, but this
  // still needs to not blow up on the way there.
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    availableDates[0]
  );
  const [selectedSlot, setSelectedSlot] = useState<
    DaySlots["slots"][number] | null
  >(null);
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

  const selectedDay = selectedDate
    ? slotsByDateKey.get(dateKeyLocal(selectedDate))
    : undefined;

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
      <div className="flex flex-col items-center gap-2 rounded-3xl bg-background p-8 text-center text-foreground">
        <p className="text-lg font-medium">Díky, termín je rezervovaný.</p>
        <p className="text-sm text-muted-foreground">
          Potvrzení a detaily ti přijdou na e-mail.
        </p>
      </div>
    );
  }

  if (daySlots.length === 0) {
    return (
      <p className="rounded-3xl bg-background p-8 text-center text-sm text-muted-foreground">
        Momentálně nemám na webu volné termíny. Napiš mi prosím na e-mail
        nebo na WhatsApp.
      </p>
    );
  }

  return (
    <div className="@container flex flex-col gap-5 rounded-3xl bg-background p-6 text-left text-foreground @2xl:p-8">
      <div className="grid gap-6 @2xl:grid-cols-[auto_auto_1fr] @2xl:items-start">
        <div className="flex flex-col gap-1.5">
          <Label>Datum</Label>
          <Calendar
            mode="single"
            required
            locale={cs}
            selected={selectedDate}
            onSelect={(date) => {
              markStarted();
              setSelectedDate(date);
              setSelectedSlot(null);
            }}
            startMonth={availableDates[0]}
            endMonth={availableDates[availableDates.length - 1]}
            disabled={(date) => !slotsByDateKey.has(dateKeyLocal(date))}
            className="[--cell-size:--spacing(9)]"
          />
        </div>

        <div className="flex flex-col gap-1.5 @2xl:w-28">
          <Label>Čas</Label>
          {/* Always maxSlots cells (padded with invisible-but-same-height
              ones) so switching between a busy day and a quiet one doesn't
              resize the widget — but only once the @2xl layout actually
              puts this column beside the calendar; hidden (not just
              invisible) below that, or the padding leaves a tall dead gap
              above the form in the stacked single-column fallback. */}
          <div className="flex flex-col gap-2">
            {Array.from({ length: maxSlots }, (_, i) => {
              const slot = selectedDay?.slots[i];
              if (!slot) {
                return (
                  <div
                    key={i}
                    aria-hidden="true"
                    className="hidden rounded-full border px-2 py-1.5 text-center text-sm @2xl:invisible @2xl:block"
                  >
                    00:00
                  </div>
                );
              }

              return (
                <button
                  key={slot.startsAtISO}
                  type="button"
                  onClick={() => {
                    markStarted();
                    track("booking_slot_select", {
                      service_type_id: serviceTypeId,
                    });
                    setSelectedSlot(slot);
                  }}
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

        <form
          action={handleSubmit}
          data-clarity-mask="true"
          className="flex flex-col gap-3 self-stretch"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="booking-name">Jméno</Label>
            <Input id="booking-name" name="name" required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="booking-email">E-mail</Label>
            <Input id="booking-email" name="email" type="email" required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="booking-phone">Telefon (nepovinné)</Label>
            <Input id="booking-phone" name="phone" type="tel" />
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-1.5">
            <Label htmlFor="booking-message">Zpráva (nepovinné)</Label>
            <Textarea
              id="booking-message"
              name="message"
              placeholder="Co bys chtěl/a řešit…"
              className="flex-1 resize-none"
            />
          </div>

          {status === "error" && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {errorMessage}
            </p>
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
    </div>
  );
}
