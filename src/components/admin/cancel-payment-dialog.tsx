"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";

import { toggleAssignmentPaid } from "@/app/admin/clients/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/drawer";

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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button size="icon-sm" variant="ghost" />}
        aria-label="Upravit platbu"
      >
        <Pencil />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Platba</DialogTitle>
        </DialogHeader>
        {paymentSummary && (
          <p className="text-sm text-muted-foreground">{paymentSummary}</p>
        )}
        <form
          action={async () => {
            await toggleAssignmentPaid(assignmentId, false);
            setOpen(false);
          }}
          className="flex justify-center"
        >
          <Button type="submit" size="sm" variant="destructive">
            Zrušit platbu
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
