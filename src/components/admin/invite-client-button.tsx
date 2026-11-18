"use client";

import { useState } from "react";

import { inviteClient } from "@/app/admin/clients/actions";
import { FormDialog } from "@/design-system/organisms/form-dialog";
import { toast } from "@/design-system/organisms/toast";
import { formatCzechDayMonth } from "@/lib/date";

// Click feedback that survives a page reload, not just the one redirect —
// see inviteClient's own comment for why that's what actually fixes "I
// clicked Pozvat three times because nothing seemed to happen."
// Sending goes through a small confirm dialog (an e-mail goes out). The
// invite greets with a plain „Ahoj,“, so there's no oslovení to fill in.
export function InviteClientButton({
  clientId,
  invitedAt,
}: {
  clientId: string;
  invitedAt: string | null;
}) {
  const [localInvitedAt, setLocalInvitedAt] = useState(invitedAt);

  const dialog = (
    <FormDialog
      trigger={localInvitedAt ? "Poslat znovu" : "Pozvat do klientské zóny"}
      triggerVariant={localInvitedAt ? "ghost" : "outline"}
      title="Pozvat do klientské zóny"
      description="Klientovi přijde e-mail s odkazem, kde si nastaví heslo a dostane se do klientské zóny."
      submitLabel="Odeslat pozvánku"
      action={async () => {
        const result = await inviteClient(clientId);
        if (result.ok) {
          toast.success(localInvitedAt ? "Pozvánka odeslána znovu." : "Pozvánka odeslána.");
          setLocalInvitedAt(result.invitedAt);
        } else {
          toast.error(result.error);
        }
      }}
    >
      {null}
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
