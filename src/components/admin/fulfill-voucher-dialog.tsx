"use client";

import { useState } from "react";

import { fulfillVoucherRequest } from "@/app/admin/poukazky/actions";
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
import { Textarea } from "@/components/ui/textarea";

// Same shape as RecordPaymentDialog (record-payment-dialog.tsx) — the
// voucher code is whatever Martin used in his own invoicing once he's
// actually sent it, not something this app generates or checks.
export function FulfillVoucherDialog({ requestId }: { requestId: string }) {
  const [open, setOpen] = useState(false);
  const action = fulfillVoucherRequest.bind(null, requestId);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>Vyřídit</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Označit jako vyřízené</DialogTitle>
        </DialogHeader>
        <form
          action={async (formData) => {
            await action(formData);
            setOpen(false);
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`fulfill-voucher-code-${requestId}`}>
              Kód poukazu (nepovinné)
            </Label>
            <Input id={`fulfill-voucher-code-${requestId}`} name="voucherCode" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`fulfill-voucher-note-${requestId}`}>
              Poznámka (nepovinné)
            </Label>
            <Textarea
              id={`fulfill-voucher-note-${requestId}`}
              name="adminNote"
              placeholder="Např. jak a kdy byla platba přijata"
              className="resize-none"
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
