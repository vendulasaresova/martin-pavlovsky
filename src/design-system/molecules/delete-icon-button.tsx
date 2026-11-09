"use client";

import { Trash2 } from "lucide-react";

import { ConfirmDialog } from "@/design-system/organisms/confirm-dialog";
import { toast } from "@/design-system/organisms/toast";
import { IconButton } from "@/design-system/atoms/icon-button";

// Shared by every "delete one row" spot across admin (training days/
// exercises/sets, nutrition foods/meals/recipes, measurements, events,
// clients, lectures, services, consultations, ...) — fixing the confirm
// step and success feedback here covers all of them at once.
export function DeleteIconButton({
  label,
  confirmMessage,
  onDelete,
}: {
  label: string;
  confirmMessage: string;
  onDelete: () => Promise<void>;
}) {
  return (
    <ConfirmDialog
      trigger={<IconButton type="button" size="sm" aria-label={label} />}
      title={confirmMessage}
      confirmLabel="Smazat"
      onConfirm={async () => {
        await onDelete();
        toast.success("Smazáno.");
      }}
    >
      <Trash2 />
    </ConfirmDialog>
  );
}
