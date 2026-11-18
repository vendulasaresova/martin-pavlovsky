"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList } from "lucide-react";

import { IntakeWizard } from "@/components/client/intake-wizard";
import { Button } from "@/design-system/atoms/button";
import { Sheet, SheetContent, SheetTitle } from "@/design-system/organisms/sheet";
import type { MyAnamnesis } from "@/lib/db/queries/anamnesis";
import { ActionCard } from "@/design-system/molecules/action-card";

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
      <ActionCard
        variant="emphasis"
        icon={<ClipboardList strokeWidth={1.5} />}
        title="Ještě jsme spolu nezačali"
        description="Vyplň vstupní anamnézu, krátký dotazník o tvém zdraví a návycích. Podle ní ti sestavím první plán a domluvíme si úvodní konzultaci."
        action={
          <Button type="button" variant="attention" size="xl" onClick={() => setWizardOpen(true)}>
            Vyplnit vstupní anamnézu
          </Button>
        }
      />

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
