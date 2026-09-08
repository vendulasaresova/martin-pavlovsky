"use client";

import { useState, useTransition } from "react";

import { registerForLecturePublic } from "@/app/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// The public site's only other "unauthenticated visitor leaves contact
// info" flow (BookingWidget, src/components/booking/booking-widget.tsx)
// is a fully inline form on the page — not viable here since a grid of
// several LectureCards would each need room for one. A focused Dialog
// (same primitive the admin CRUD dialogs use, e.g. add-assignment-dialog.tsx)
// fits a lot better for "one small form triggered from a card in a grid".
export function LectureRegistrationDialog({
  lectureId,
  lectureTitle,
}: {
  lectureId: string;
  lectureTitle: string;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      // Reset for next time, after the close animation has room to play.
      setTimeout(() => {
        setError(null);
        setSuccess(false);
      }, 200);
    }
  }

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await registerForLecturePublic({
        lectureId,
        name: String(formData.get("name") ?? ""),
        email: String(formData.get("email") ?? ""),
        phone: String(formData.get("phone") ?? ""),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSuccess(true);
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button type="button" className="h-10 w-full px-6" />}>
        Zaregistrovat se
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{lectureTitle}</DialogTitle>
        </DialogHeader>

        {success ? (
          <p className="text-sm text-muted-foreground">
            Registrace přijata — těšíme se na tebe!
          </p>
        ) : (
          <form action={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lecture-reg-name">Jméno</Label>
              <Input id="lecture-reg-name" name="name" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lecture-reg-email">E-mail</Label>
              <Input id="lecture-reg-email" name="email" type="email" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lecture-reg-phone">Telefon (nepovinné)</Label>
              <Input id="lecture-reg-phone" name="phone" type="tel" />
            </div>

            {error && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}

            <DialogFooter>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Odesílám…" : "Zaregistrovat se"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
