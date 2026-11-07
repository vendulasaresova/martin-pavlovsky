"use client";

import { useState, type ReactNode } from "react";

import { Button } from "@/design-system/atoms/button";
import { SubmitButton } from "@/design-system/atoms/submit-button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetForm,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/design-system/organisms/sheet";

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
  submitDisabled = false,
  confirmUnpaid,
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
  // The footer's submit stays visible but inactive until there's something
  // to submit (e.g. no macros calculated yet).
  submitDisabled?: boolean;
  // When set, the dialog opens on a one-time "tahle služba ještě není
  // zaplacená" screen instead of the real form — "Ano, pokračovat" reveals
  // the form below it (same dialog, no extra click to reopen anything),
  // "Zrušit" just closes. Martin's own call (2026-10): a plan is cheap to
  // create by mistake for someone who hasn't paid, so ask once up front
  // instead of expecting him to check the payment tab first every time.
  // Re-asks on next open — this isn't a one-time-ever acknowledgement, the
  // assignment could still be unpaid next time too.
  confirmUnpaid?: { description: string };
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setConfirmed(false);
        onOpenChange?.(next);
      }}
    >
      <SheetTrigger
        render={<Button size={triggerSize} variant={triggerVariant} aria-label={triggerAriaLabel} />}
      >
        {trigger}
      </SheetTrigger>
      {confirmUnpaid && !confirmed ? (
        <SheetContent className={contentClassName}>
          <SheetHeader>
            <SheetTitle>Tahle služba ještě není zaplacená</SheetTitle>
          </SheetHeader>
          <SheetBody>
            <p className="text-sm text-muted-foreground">{confirmUnpaid.description}</p>
          </SheetBody>
          <SheetFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
              Zrušit
            </Button>
            <Button type="button" size="sm" onClick={() => setConfirmed(true)}>
              Ano, pokračovat
            </Button>
          </SheetFooter>
        </SheetContent>
      ) : (
        <SheetContent className={contentClassName}>
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
            {description && <SheetDescription>{description}</SheetDescription>}
          </SheetHeader>
          <SheetForm
            action={
              autoClose
                ? async (formData: FormData) => {
                    await action(formData);
                    setOpen(false);
                    onSubmitted?.();
                  }
                : action
            }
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
            <SheetBody className="flex flex-col gap-4">{children}</SheetBody>
            <SheetFooter>
                <SubmitButton size="sm" loadingText="Ukládám…" disabled={submitDisabled}>
                  {submitLabel}
                </SubmitButton>
              </SheetFooter>
          </SheetForm>
        </SheetContent>
      )}
    </Sheet>
  );
}
