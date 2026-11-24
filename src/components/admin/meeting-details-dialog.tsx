"use client";

import { ChevronRight } from "lucide-react";

import {
  confirmBookingPayment,
  deleteMeetingEvent,
  resolveBookingRefund,
  updateMeetingEvent,
} from "@/app/admin/clients/actions";
import { TimePickerField } from "@/components/admin/time-picker-field";
import { DatePickerField } from "@/design-system/molecules/date-picker-field";
import { Button } from "@/design-system/atoms/button";
import { ConfirmDialog } from "@/design-system/organisms/confirm-dialog";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetForm, SheetHeader, SheetTitle } from "@/design-system/organisms/sheet";
import { RichTextEditor } from "@/design-system/organisms/rich-text-editor";
import { toast } from "@/design-system/organisms/toast";
import type { ClientMeetingEvent } from "@/lib/db/queries/meetings";
import { dateKeyLocal, formatCzechDate, formatCzechTime } from "@/lib/date";
import { LinkButton } from "@/design-system/atoms/link-button";
import { Field } from "@/design-system/molecules/field";
import { formatPrice } from "@/lib/price";

const STATUS_LABEL: Record<string, string> = {
  booked: "naplánováno",
  completed: "hotovo",
  cancelled: "zrušeno",
};

// Payment + refund state of a booking made through createClientBooking
// (client/actions.ts) — see calendar_events' deposit_amount_cents/
// refund_cents in schema.ts. "Zaplaceno" here is a shortcut to the same
// markOrderPaid as the objednávka's own button (lib/order-payment.ts). Only renders anything when
// there's actually something to show: an assignment paid some other way
// (a balíček unit, cash recorded elsewhere) leaves both fields null and this
// renders nothing.
function MeetingPaymentSection({
  clientId,
  meeting,
}: {
  clientId: string;
  meeting: ClientMeetingEvent;
}) {
  const currency = meeting.currency ?? "CZK";

  if (meeting.depositAmountCents != null && !meeting.paidAt) {
    return (
      <div className="flex flex-col gap-2 rounded-box bg-muted px-3 py-2.5">
        <p className="text-sm text-foreground">
          Čeká na platbu ·{" "}
          <span className="font-medium">
            {formatPrice(meeting.depositAmountCents, currency)}
          </span>
          {meeting.cashRemainderCents != null && (
            <span className="text-muted-foreground">
              {" "}
              (+ {formatPrice(meeting.cashRemainderCents, currency)} hotově na místě)
            </span>
          )}
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="self-start"
          onClick={async () => {
            await confirmBookingPayment(clientId, meeting.id);
            toast.success("Zaplaceno, platba je zaznamenaná u objednávky.");
          }}
        >
          Zaplaceno
        </Button>
      </div>
    );
  }

  if (meeting.refundCents != null) {
    if (meeting.refundResolvedAt) {
      return (
        <p className="text-sm text-muted-foreground">
          Vráceno {formatPrice(meeting.refundCents, currency)} ·{" "}
          {formatCzechDate(dateKeyLocal(meeting.refundResolvedAt))}
        </p>
      );
    }
    return (
      <div className="flex flex-col gap-2 rounded-box bg-muted px-3 py-2.5">
        <p className="text-sm text-foreground">
          Storno: vrátit klientovi{" "}
          <span className="font-medium">
            {formatPrice(meeting.refundCents, currency)}
          </span>
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="self-start"
          onClick={async () => {
            await resolveBookingRefund(clientId, meeting.id);
            toast.success("Vrácení potvrzeno.");
          }}
        >
          Potvrdit vrácení peněz
        </Button>
      </div>
    );
  }

  if (meeting.depositAmountCents != null && meeting.paidAt) {
    return (
      <p className="text-sm text-muted-foreground">
        Zaplaceno {formatPrice(meeting.depositAmountCents, currency)} ·{" "}
        {formatCzechDate(dateKeyLocal(meeting.paidAt))}
        {meeting.cashRemainderCents != null &&
          ` · doplatek ${formatPrice(meeting.cashRemainderCents, currency)} hotově na místě`}
      </p>
    );
  }

  return null;
}

function DeleteMeetingButton({
  clientId,
  meetingId,
  onDeleted,
}: {
  clientId: string;
  meetingId: string;
  onDeleted: () => void;
}) {
  return (
    <ConfirmDialog
      trigger={<Button type="button" variant="destructive" size="sm" />}
      title="Opravdu smazat tento termín?"
      confirmLabel="Smazat"
      onConfirm={async () => {
        await deleteMeetingEvent(clientId, meetingId);
        onDeleted();
        toast.success("Termín smazán.");
      }}
    >
      Smazat
    </ConfirmDialog>
  );
}

export function MeetingDetailsDialog({
  clientId,
  meeting,
  onOpenChange,
}: {
  clientId: string;
  meeting: ClientMeetingEvent | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={meeting !== null} onOpenChange={onOpenChange}>
      <SheetContent>
        {meeting && (
          <>
            <SheetHeader>
              <SheetTitle>{meeting.serviceName ?? "Termín"}</SheetTitle>
              <p className="text-sm text-muted-foreground">
                {STATUS_LABEL[meeting.status] ?? meeting.status}
              </p>
            </SheetHeader>
            <SheetForm
              key={meeting.id}
              action={async (formData) => {
                await updateMeetingEvent(clientId, meeting.id, formData);
                onOpenChange(false);
              }}
            >
              <SheetBody className="flex flex-col gap-4">
              <MeetingPaymentSection clientId={clientId} meeting={meeting} />
            {/* Preparing a training's content and logging its sets lives in
                the Trénink tab; Termíny stays the plain calendar overview. */}
            {meeting.serviceCategory === "trenink" && meeting.status !== "cancelled" && (
              <LinkButton
                href={`/admin/clients/${clientId}?tab=trenink`}
                variant="outline"
                size="sm"
                className="self-start"
              >
                {meeting.trainingPlanId ? "Obsah tréninku" : "Připravit trénink"}
                <ChevronRight aria-hidden />
              </LinkButton>
            )}
              <Field label="Datum">
                <DatePickerField
                  name="date"
                  defaultValue={dateKeyLocal(meeting.startsAt)}
                />
              </Field>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Field label="Od" className="flex-1">
                  <TimePickerField
                    name="startTime"
                    defaultValue={formatCzechTime(meeting.startsAt)}
                  />
                </Field>
                <Field label="Do" className="flex-1">
                  <TimePickerField
                    name="endTime"
                    defaultValue={formatCzechTime(meeting.endsAt)}
                  />
                </Field>
              </div>
              <Field label="Poznámka (jen pro tebe)">
                <RichTextEditor
                  name="notes"
                  defaultValue={meeting.notes ?? ""}
                  placeholder="Poznámka k termínu…"
                />
              </Field>
              <Field label="Vzkaz pro klienta">
                <RichTextEditor
                  name="clientMessage"
                  defaultValue={meeting.clientMessage ?? ""}
                  placeholder="Co si z toho odnést…"
                />
              </Field>
              </SheetBody>
              <SheetFooter className="sm:justify-between">
                <DeleteMeetingButton
                  clientId={clientId}
                  meetingId={meeting.id}
                  onDeleted={() => onOpenChange(false)}
                />
                <Button type="submit" size="sm">Uložit</Button>
              </SheetFooter>
            </SheetForm>
          </>
        )}
          </SheetContent>
    </Sheet>
  );
}
