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

// Records a cash/bank-transfer payment (see recordManualPayment) — the
// counterpart to the client zone's own Stripe(-mock) checkout, for services
// the client paid for outside the app. Amount defaults to the assignment's
// price but stays editable (a discount, a partial payment, ...).
// `action`/`triggerLabel` are overridable so AssignmentOrderCard can reuse
// this same dialog for a public-website plán+konzultace pair
// (confirmPublicOrder settles both, see that action's own comment) without
// a near-duplicate dialog component.
export function RecordPaymentDialog({
  assignmentId,
  defaultAmountKc,
  action: actionProp = recordManualPayment,
  triggerLabel = "Zaznamenat platbu",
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
          <SheetTitle>{triggerLabel}</SheetTitle>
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
