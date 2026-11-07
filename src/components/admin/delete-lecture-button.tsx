"use client";

import { deleteLecture } from "@/app/admin/lectures/actions";
import { Button } from "@/design-system/atoms/button";
import { ConfirmDialog } from "@/design-system/organisms/confirm-dialog";

// Same shape as DeleteEventButton (event-details-dialog.tsx) — ConfirmDialog
// + a direct async action call instead of a submit button. Redirects back
// to the list on success (deleteLecture ends in redirect()), unlike
// DeleteEventButton, which just closes its dialog in place — this lives on
// the edit page itself, so it has to navigate away from a URL that no
// longer resolves to anything. No toast here: the redirect means there's no
// page left to show one on.
export function DeleteLectureButton({ lectureId }: { lectureId: string }) {
  return (
    <ConfirmDialog
      trigger={<Button type="button" variant="destructive" size="sm" />}
      title="Opravdu smazat tuto přednášku?"
      confirmLabel="Smazat"
      onConfirm={() => deleteLecture(lectureId, new FormData())}
    >
      Smazat
    </ConfirmDialog>
  );
}
