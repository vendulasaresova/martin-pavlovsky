"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";

import { toggleAssignmentPaid } from "@/app/admin/clients/actions";
import { IconButton } from "@/design-system/atoms/icon-button";
import { SubmitButton } from "@/design-system/atoms/submit-button";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetForm, SheetHeader, SheetTitle, SheetTrigger } from "@/design-system/organisms/sheet";

// The other side of RecordPaymentDialog — an already-marked-paid assignment
// opens this instead of toggling straight back to unpaid on a single click,
// so undoing a payment is a deliberate step (with the actual payment it's
// undoing shown right there) rather than one accidental tap away.
// `paymentSummary` arrives pre-formatted from the server component (rather
// than a raw PaymentRecord) — @/lib/db/queries/payments pulls in
// @/lib/supabase/server (next/headers), which can't be bundled into a
// client component.
export function CancelPaymentDialog({
  assignmentId,
  paymentSummary,
}: {
  assignmentId: string;
  paymentSummary?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<IconButton size="sm" variant="ghost" aria-label="Upravit platbu" />}
      >
        <Pencil />
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Platba</SheetTitle>
        </SheetHeader>
        <SheetForm
          action={async () => {
            await toggleAssignmentPaid(assignmentId, false);
            setOpen(false);
          }}
        >
          <SheetBody>
            {paymentSummary && <p className="text-sm text-muted-foreground">{paymentSummary}</p>}
          </SheetBody>
          <SheetFooter>
            <SubmitButton size="sm" variant="destructive" loadingText="Ruším…">
              Zrušit platbu
            </SubmitButton>
          </SheetFooter>
        </SheetForm>
      </SheetContent>
    </Sheet>
  );
}
