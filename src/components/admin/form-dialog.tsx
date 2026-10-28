"use client";

import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/drawer";

// Shared chrome for every "+ Přidat X" admin dialog: trigger button, open
// state, header, and the "close after a successful submit" form wrapper —
// the one piece that was duplicated verbatim across 8 near-identical
// add-*-dialog.tsx files. Each of those keeps its own field markup as
// `children` (that's the part that's genuinely different per dialog) and
// stays a small component of its own — this only takes over the scaffolding
// around it, not the dialogs themselves.
export function FormDialog({
  trigger,
  triggerVariant = "outline",
  triggerSize = "sm",
  triggerAriaLabel,
  title,
  description,
  action,
  submitLabel = "Přidat",
  contentClassName,
  onOpenChange,
  onSubmitted,
  // false when the action always redirects on success (e.g. straight to an
  // editor page) — that unmounts the dialog on its own, so calling
  // setOpen(false) after it would either be a no-op or fight the
  // navigation. See add-training-plan-dialog.tsx for the case this exists for.
  autoClose = true,
  hideFooterSubmit = false,
  children,
}: {
  trigger: ReactNode;
  triggerVariant?: "outline" | "default" | "ghost";
  // "icon-sm" for an icon-only trigger (pass triggerAriaLabel with it).
  triggerSize?: "sm" | "icon-sm";
  triggerAriaLabel?: string;
  title: ReactNode;
  description?: ReactNode;
  action: (formData: FormData) => Promise<void>;
  submitLabel?: string;
  contentClassName?: string;
  // Extra caller-side hook for state that lives outside the form (e.g. a
  // combobox selection) and needs resetting when the dialog closes for any
  // reason — backdrop click, Escape, or a successful submit.
  onOpenChange?: (open: boolean) => void;
  // Same kind of extra state, but only reset after a successful submit.
  onSubmitted?: () => void;
  autoClose?: boolean;
  // Skips the standard footer submit button — for a dialog whose own
  // content already has a more meaningfully-placed `type="submit"` button
  // of its own (e.g. right under a summary the button actually confirms,
  // not stranded at the very bottom of an otherwise unrelated form). See
  // add-nutrition-plan-dialog.tsx.
  hideFooterSubmit?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        onOpenChange?.(next);
      }}
    >
      <DialogTrigger
        render={<Button size={triggerSize} variant={triggerVariant} aria-label={triggerAriaLabel} />}
      >
        {trigger}
      </DialogTrigger>
      <DialogContent className={contentClassName}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
        <form
          action={
            autoClose
              ? async (formData: FormData) => {
                  await action(formData);
                  setOpen(false);
                  onSubmitted?.();
                }
              : action
          }
          className="flex flex-col gap-4"
          // Browsers implicitly submit a form when Enter is pressed inside
          // any single-line <input>, using whatever the first submit button
          // happens to be — with only one real "Přidat" button per dialog,
          // that fires it even for a dialog full of calculator-style number
          // fields where Enter is just "confirm this one value, not the
          // whole form" (see macro-calculator.tsx). Only <input> elements
          // trigger that browser default, so this leaves Enter/Space on the
          // submit button itself, and Enter inside a <textarea>, alone.
          onKeyDown={(e) => {
            if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
              e.preventDefault();
            }
          }}
        >
          {children}
          {!hideFooterSubmit && (
            <DialogFooter>
              <Button type="submit" size="sm">{submitLabel}</Button>
            </DialogFooter>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
