import { ShoppingBag } from "lucide-react";

import { Card, CardContent } from "@/design-system/molecules/card";
import { IconChip } from "@/design-system/atoms/icon-chip";
import { LinkButton } from "@/design-system/atoms/link-button";

// The one always-visible way into /client/objednat — a client who already
// has everything they came for (no missing plan, nothing urgent) would
// otherwise never see that ordering more is even possible from in here, the
// same quiet-nudge weight as EmptyScheduleCard's own dashed cards, not the
// bold bg-primary IntakePromptCard gets (nothing here is blocking anything).
export function OrderMoreCard() {
  return (
    <Card>
      <CardContent className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <IconChip size="lg">
            <ShoppingBag className="size-4" strokeWidth={1.5} />
          </IconChip>
          <div className="flex flex-col gap-0.5">
            <h3 className="font-medium text-foreground">Chceš přidat další službu?</h3>
            <p className="text-sm text-muted-foreground">
              Nutriční nebo tréninkový plán, balíček konzultací, masáž — objednáš si to rovnou tady.
            </p>
          </div>
        </div>
        <LinkButton
          href="/client/objednat"
          size="xl"
          variant="outline"
          className="w-full sm:w-auto"
        >
          Zobrazit nabídku
        </LinkButton>
      </CardContent>
    </Card>
  );
}
