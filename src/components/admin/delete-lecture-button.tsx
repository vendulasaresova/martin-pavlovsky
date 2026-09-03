"use client";

import { useTransition } from "react";

import { deleteLecture } from "@/app/admin/lectures/actions";
import { Button } from "@/components/ui/button";

// Same shape as DeleteEventButton (event-details-dialog.tsx) — useTransition
// + confirm() + a direct async action call instead of a submit button.
// Redirects back to the list on success (deleteLecture ends in redirect()),
// unlike DeleteEventButton, which just closes its dialog in place — this
// lives on the edit page itself, so it has to navigate away from a URL that
// no longer resolves to anything.
export function DeleteLectureButton({ lectureId }: { lectureId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="destructive"
      disabled={pending}
      onClick={() => {
        if (!confirm("Opravdu smazat tuto přednášku?")) return;
        startTransition(async () => {
          await deleteLecture(lectureId, new FormData());
        });
      }}
    >
      {pending ? "Mažu…" : "Smazat"}
    </Button>
  );
}
