"use client";

import { useState } from "react";

import { recordManualPayment } from "@/app/admin/clients/actions";
import { DatePickerField } from "@/components/date-picker-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { todayDateString } from "@/lib/date";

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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        {triggerLabel}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{triggerLabel}</DialogTitle>
        </DialogHeader>
        <form
          action={async (formData) => {
            await action(formData);
            setOpen(false);
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`record-payment-amount-${assignmentId}`}>
              Částka (Kč)
            </Label>
            <Input
              id={`record-payment-amount-${assignmentId}`}
              name="amountKc"
              type="number"
              min="1"
              step="1"
              defaultValue={defaultAmountKc ?? undefined}
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`record-payment-date-${assignmentId}`}>
              Datum platby
            </Label>
            <DatePickerField
              id={`record-payment-date-${assignmentId}`}
              name="paidAtDate"
              defaultValue={todayDateString()}
            />
          </div>
          <div className="flex justify-center">
            <Button type="submit" size="sm">Uložit</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
