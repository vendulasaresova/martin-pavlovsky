"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList } from "lucide-react";

import { IntakeWizard } from "@/components/client/intake-wizard";
import { Button } from "@/design-system/atoms/button";
import { Card, CardContent } from "@/design-system/molecules/card";
import { Sheet, SheetContent, SheetTitle } from "@/design-system/organisms/sheet";
import type { MyAnamnesis } from "@/lib/db/queries/anamnesis";

// The one genuinely blocking first step — no plan, no booking history, no
// stats worth looking at yet, so it used to compete for attention as just
// another dashed card buried under "Nejbližší termíny" (EmptyScheduleCard),
// styled the same as much lower-stakes nudges like "napiš mi na WhatsApp".
// Pulled out into its own full-width spot above everything else instead,
// same bold bg-primary treatment as the hero "Tvůj postup" card right below
// it — the two are the only things on this page worth that much weight.
export function IntakePromptCard({ anamnesis }: { anamnesis: MyAnamnesis | null }) {
  const router = useRouter();
  const [wizardOpen, setWizardOpen] = useState(false);

  return (
    <>
      <Card variant="inverse">
        <CardContent className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-foreground/10 text-primary-foreground">
              <ClipboardList className="size-5" strokeWidth={1.5} />
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className="font-semibold tracking-tight">Ještě jsme spolu nezačali</h2>
              <p className="text-sm text-primary-foreground/80">
                Vyplň krátký dotazník o sobě, podle něj ti sestavím první plán a domluvíme si
                úvodní konzultaci.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="xl"
            variant="secondary"
            className="w-full sm:w-auto"
            onClick={() => setWizardOpen(true)}
          >
            Vyplnit dotazník
          </Button>
        </CardContent>
      </Card>

      <Sheet open={wizardOpen} onOpenChange={setWizardOpen}>
        {/* keepMounted: closing this sheet (on purpose or by an accidental
            outside click) must not lose whatever step the client was on —
            the draft is saved to the DB on every "Další" and on unmount, but
            this component only remounts (re-reading its `existing` prop,
            a stale snapshot from page load) on a real navigation, not on
            reopening the same sheet. Staying mounted keeps its own
            `answers`/`step` state alive across that, independent of the
            draft-save round trip. */}
        <SheetContent
         
          keepMounted
        >
          <SheetTitle className="sr-only">Něco o mě</SheetTitle>
          <IntakeWizard
            existing={anamnesis}
            onSubmitted={() => {
              setWizardOpen(false);
              router.refresh();
            }}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
