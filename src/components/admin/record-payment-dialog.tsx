"use client";

import { useState } from "react";

import { recordManualPayment } from "@/app/admin/clients/actions";
import { DatePickerField } from "@/design-system/molecules/date-picker-field";
import { Button } from "@/design-system/atoms/button";
import { SubmitButton } from "@/design-system/atoms/submit-button";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetForm, SheetHeader, SheetTitle, SheetTrigger } from "@/design-system/organisms/sheet";
import { Input } from "@/design-system/atoms/input";
import { todayDateString } from "@/lib/date";
import { Field } from "@/design-system/molecules/field";

// "Zaplaceno": records a QR/cash payment for an objednávka (see
// recordManualPayment), the same button in the client's Objednávky and on
// the Platby page. Amount defaults to what's waiting to be paid (the
// termín's QR amount for a booking, else the price) but stays editable (a
// discount, a partial payment, ...), and so does the date.
// `action`/`triggerLabel` are overridable so other callers (e.g. lecture
// registrations, a different table entirely) can reuse this same dialog
// without a near-duplicate dialog component.
export function RecordPaymentDialog({
  assignmentId,
  defaultAmountKc,
  action: actionProp = recordManualPayment,
  triggerLabel = "Zaplaceno",
}: {
  assignmentId: string;
  defaultAmountKc: number | null;
  action?: (assignmentId: string, formData: FormData) => Promise<void>;
  triggerLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const action = actionProp.bind(null, assignmentId);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button size="sm" variant="outline" />}>
        {triggerLabel}
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Zaznamenat platbu</SheetTitle>
        </SheetHeader>
        <SheetForm
          action={async (formData) => {
            await action(formData);
            setOpen(false);
          }}
        >
          <SheetBody className="flex flex-col gap-4">
            <Field label="Částka (Kč)" htmlFor={`record-payment-amount-${assignmentId}`}>
              <Input
                id={`record-payment-amount-${assignmentId}`}
                name="amountKc"
                type="number"
                min="1"
                step="1"
                defaultValue={defaultAmountKc ?? undefined}
                required
              />
            </Field>
            <Field label="Datum platby" htmlFor={`record-payment-date-${assignmentId}`}>
              <DatePickerField
                id={`record-payment-date-${assignmentId}`}
                name="paidAtDate"
                defaultValue={todayDateString()}
              />
            </Field>
          </SheetBody>
          <SheetFooter>
            <SubmitButton size="sm" />
          </SheetFooter>
        </SheetForm>
      </SheetContent>
    </Sheet>
  );
}
