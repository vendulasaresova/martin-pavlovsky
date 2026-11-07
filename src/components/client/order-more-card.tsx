import { ShoppingBag } from "lucide-react";

import { LinkButton } from "@/design-system/atoms/link-button";
import { ActionCard } from "@/design-system/molecules/action-card";

// The one always-visible way into /client/objednat — a client who already
// has everything they came for (no missing plan, nothing urgent) would
// otherwise never see that ordering more is even possible from in here, the
// same quiet-nudge weight as EmptyScheduleCard's own dashed cards, not the
// bold bg-primary IntakePromptCard gets (nothing here is blocking anything).
export function OrderMoreCard() {
  return (
    <ActionCard
      icon={<ShoppingBag strokeWidth={1.5} />}
      title="Chceš přidat další službu?"
      description="Nutriční nebo tréninkový plán, balíček konzultací, masáž — objednáš si to rovnou tady."
      action={
        <LinkButton href="/client/objednat" size="xl" variant="outline">
          Zobrazit nabídku
        </LinkButton>
      }
    />
  );
}
