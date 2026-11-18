"use client";

import { Send } from "lucide-react";

import { notifyPlanReady } from "@/app/admin/clients/actions";
import { Button } from "@/design-system/atoms/button";
import { ConfirmDialog } from "@/design-system/organisms/confirm-dialog";
import { toast } from "@/design-system/organisms/toast";

// In the plan editors: tells the client by e-mail that their plan is ready
// in the client zone. Manual on purpose, a plan is visible (and mostly
// empty) from the moment it's created.
export function NotifyPlanReadyButton({
  clientId,
  kind,
  planId,
}: {
  clientId: string;
  kind: "nutrition" | "training";
  planId: string;
}) {
  return (
    <ConfirmDialog
      trigger={<Button type="button" variant="outline" size="sm" />}
      title="Poslat klientovi e-mail?"
      description="Klientovi přijde e-mail, že má plán připravený v klientské zóně, s odkazem rovnou na něj."
      confirmLabel="Poslat"
      cancelLabel="Zpět"
      destructive={false}
      onConfirm={async () => {
        const result = await notifyPlanReady(clientId, kind, planId);
        if (result.ok) toast.success("E-mail klientovi odešel.");
        else toast.error(result.error);
      }}
    >
      <Send />
      Plán je hotový, dát vědět
    </ConfirmDialog>
  );
}
