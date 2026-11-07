"use client";

import { useState } from "react";

import { deleteClientPermanently } from "@/app/admin/clients/actions";
import { Button } from "@/design-system/atoms/button";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetForm, SheetHeader, SheetTitle, SheetTrigger } from "@/design-system/organisms/sheet";
import { Input } from "@/design-system/atoms/input";
import { Field } from "@/design-system/molecules/field";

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
    <Sheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setConfirmText("");
      }}
    >
      <SheetTrigger render={<Button variant="destructive" size="sm" />}>
        Smazat klienta natrvalo
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Smazat klienta natrvalo</SheetTitle>
          <SheetDescription>
            Nevratně se smažou všechna data klienta — anamnéza, měření,
            plány, konzultace i platby. Případný přístup do klientské zóny
            bude zrušen. Termíny v kalendáři zůstanou, jen bez vazby na
            klienta.
          </SheetDescription>
        </SheetHeader>
        <SheetForm action={action}>
          <SheetBody className="flex flex-col gap-4">
            <Field label={<>Pro potvrzení napiš jméno klienta:{" "}
              <span className="font-medium text-foreground">{clientName}</span></>} htmlFor="confirm-delete-name">
            <Input
              id="confirm-delete-name"
              name="confirmName"
              value={confirmText}
              onChange={(event) => setConfirmText(event.target.value)}
              autoComplete="off"
            />
          </Field>
          </SheetBody>
          <SheetFooter>
            <Button type="submit" variant="destructive" size="sm" disabled={!canSubmit}>
              Smazat natrvalo
            </Button>
          </SheetFooter>
        </SheetForm>
      </SheetContent>
    </Sheet>
  );
}
