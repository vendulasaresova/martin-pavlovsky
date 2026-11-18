"use client";

import { useState } from "react";

import { inviteClient } from "@/app/admin/clients/actions";
import { Input } from "@/design-system/atoms/input";
import { Field } from "@/design-system/molecules/field";
import { FormDialog } from "@/design-system/organisms/form-dialog";
import { toast } from "@/design-system/organisms/toast";
import { formatCzechDayMonth } from "@/lib/date";
import { greeting, suggestSalutation, usableSalutation } from "@/lib/salutation";

// Click feedback that survives a page reload, not just the one redirect —
// see inviteClient's own comment for why that's what actually fixes "I
// clicked Pozvat three times because nothing seemed to happen."
// Sending goes through a small dialog: e-mails greet the client by first
// name („Ahoj Jano,“), which the admin confirms here, prefilled from the
// saved one or guessed from the name. Saved on the client, every later
// e-mail uses it too.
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
  const [value, setValue] = useState(usableSalutation(salutation) ?? suggestSalutation(clientName));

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
      <Field label="Oslovení v e-mailech" htmlFor="invite-salutation">
        <Input
          id="invite-salutation"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Jano / Petře"
        />
        <p className="text-xs text-muted-foreground">
          Křestní jméno v 5. pádě. Platí i pro další e-maily klientovi. Prázdné = jen „Ahoj,“.
        </p>
      </Field>
      <div className="rounded-box bg-muted px-3 py-2.5 text-sm">
        <span className="text-muted-foreground">Mail začne: </span>
        {greeting(value)}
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
