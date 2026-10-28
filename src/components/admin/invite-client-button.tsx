"use client";

import { useState } from "react";

import { inviteClient } from "@/app/admin/clients/actions";
import { FormDialog } from "@/components/admin/form-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { formatCzechDayMonth } from "@/lib/date";
import { suggestSalutation } from "@/lib/salutation";

// Click feedback that survives a page reload, not just the one redirect —
// see inviteClient's own comment for why that's what actually fixes "I
// clicked Pozvat three times because nothing seemed to happen."
// Sending goes through a small dialog: the invite e-mail greets the client
// by oslovení ("Dobrý den, paní Nováková,"), which the admin confirms first
// — prefilled from the saved one, or guessed from the name.
export function InviteClientButton({
  clientId,
  clientName,
  invitedAt,
  salutation,
}: {
  clientId: string;
  clientName: string;
  invitedAt: string | null;
  salutation: string | null;
}) {
  const [localInvitedAt, setLocalInvitedAt] = useState(invitedAt);
  const [value, setValue] = useState(salutation ?? suggestSalutation(clientName));

  const dialog = (
    <FormDialog
      trigger={localInvitedAt ? "Poslat znovu" : "Pozvat do klientské zóny"}
      triggerVariant={localInvitedAt ? "ghost" : "outline"}
      title="Pozvat do klientské zóny"
      submitLabel="Odeslat pozvánku"
      action={async () => {
        const result = await inviteClient(clientId, value);
        if (result.ok) {
          toast.success(localInvitedAt ? "Pozvánka odeslána znovu." : "Pozvánka odeslána.");
          setLocalInvitedAt(result.invitedAt);
        } else {
          toast.error(result.error);
        }
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="invite-salutation">Oslovení v e-mailu</Label>
        <Input
          id="invite-salutation"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="paní Nováková / pane Nováku"
        />
        <p className="text-xs text-muted-foreground">
          Zkontrolujte tvar (5. pád). Prázdné = jen „Dobrý den,“.
        </p>
      </div>
      <div className="rounded-xl bg-muted px-3 py-2.5 text-sm">
        <span className="text-muted-foreground">Mail začne: </span>
        Dobrý den{value.trim() ? `, ${value.trim()}` : ""},
      </div>
    </FormDialog>
  );

  if (localInvitedAt) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">
          Pozvánka odeslána {formatCzechDayMonth(new Date(localInvitedAt))}
        </span>
        {dialog}
      </div>
    );
  }

  return dialog;
}
