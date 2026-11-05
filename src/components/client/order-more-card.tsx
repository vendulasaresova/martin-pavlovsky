import Link from "next/link";
import { ShoppingBag } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

// The one always-visible way into /client/objednat — a client who already
// has everything they came for (no missing plan, nothing urgent) would
// otherwise never see that ordering more is even possible from in here, the
// same quiet-nudge weight as EmptyScheduleCard's own dashed cards, not the
// bold bg-primary IntakePromptCard gets (nothing here is blocking anything).
export function OrderMoreCard() {
  return (
    <Card className="rounded-2xl border-dashed">
      <CardContent className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
            <ShoppingBag className="size-4" strokeWidth={1.5} />
          </div>
          <div className="flex flex-col gap-0.5">
            <h3 className="font-medium text-foreground">Chceš přidat další službu?</h3>
            <p className="text-sm text-muted-foreground">
              Nutriční nebo tréninkový plán, balíček konzultací, masáž — objednáš si to rovnou tady.
            </p>
          </div>
        </div>
        <Button
          type="button"
          size="xl"
          variant="outline"
          className="w-full sm:w-auto"
          render={<Link href="/client/objednat" />}
        >
          Zobrazit nabídku
        </Button>
      </CardContent>
    </Card>
  );
}
