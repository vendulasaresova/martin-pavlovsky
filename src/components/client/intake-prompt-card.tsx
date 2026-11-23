import { ClipboardList } from "lucide-react";

import { LinkButton } from "@/design-system/atoms/link-button";
import { ActionCard } from "@/design-system/molecules/action-card";

// The one genuinely blocking first step — no plan, no booking history, no
// stats worth looking at yet, so it used to compete for attention as just
// another dashed card buried under "Nejbližší termíny" (EmptyScheduleCard),
// styled the same as much lower-stakes nudges like "napiš mi na WhatsApp".
// Pulled out into its own full-width spot above everything else instead,
// same bold bg-primary treatment as the hero "Tvůj postup" card right below
// it — the two are the only things on this page worth that much weight.
// Opens the questionnaire on its own page (/client/anamneza).
export function IntakePromptCard() {
  return (
    <ActionCard
      variant="emphasis"
      icon={<ClipboardList strokeWidth={1.5} />}
      title="Ještě jsme spolu nezačali"
      description="Vyplň vstupní anamnézu, krátký dotazník o tvém zdraví a návycích. Podle ní ti sestavím první plán a domluvíme si úvodní konzultaci."
      action={
        <LinkButton href="/client/anamneza" variant="attention" size="xl">
          Vyplnit vstupní anamnézu
        </LinkButton>
      }
    />
  );
}
