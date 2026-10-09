"use client";

import { cancelVoucherRequest } from "@/app/admin/poukazky/actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function CancelVoucherRequestButton({ requestId }: { requestId: string }) {
  return (
    <ConfirmDialog
      trigger={<Button type="button" variant="outline" size="sm" />}
      title="Opravdu zrušit tuto žádost?"
      confirmLabel="Zrušit žádost"
      onConfirm={() => cancelVoucherRequest(requestId)}
    >
      Zrušit
    </ConfirmDialog>
  );
}
