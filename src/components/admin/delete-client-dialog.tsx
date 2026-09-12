"use client";

import { useState } from "react";

import { deleteClientPermanently } from "@/app/admin/clients/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// GDPR right-to-erasure trigger — irreversible, so it's gated behind typing
// the client's exact name (same "type to confirm" pattern as GitHub repo
// deletion), checked again server-side in deleteClientPermanently since a
// disabled button is only a UI nicety, not real protection.
export function DeleteClientDialog({
  clientId,
  clientName,
}: {
  clientId: string;
  clientName: string;
}) {
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const action = deleteClientPermanently.bind(null, clientId);
  const canSubmit = confirmText === clientName;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setConfirmText("");
      }}
    >
      <DialogTrigger render={<Button variant="destructive" size="sm" />}>
        Smazat klienta natrvalo
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Smazat klienta natrvalo</DialogTitle>
          <DialogDescription>
            Nevratně se smažou všechna data klienta — anamnéza, měření,
            plány, konzultace i platby. Případný přístup do klientské zóny
            bude zrušen. Termíny v kalendáři zůstanou, jen bez vazby na
            klienta.
          </DialogDescription>
        </DialogHeader>
        <form action={action} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="confirm-delete-name">
              Pro potvrzení napiš jméno klienta:{" "}
              <span className="font-medium text-foreground">{clientName}</span>
            </Label>
            <Input
              id="confirm-delete-name"
              name="confirmName"
              value={confirmText}
              onChange={(event) => setConfirmText(event.target.value)}
              autoComplete="off"
            />
          </div>
          <DialogFooter>
            <Button type="submit" variant="destructive" size="sm" disabled={!canSubmit}>
              Smazat natrvalo
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
