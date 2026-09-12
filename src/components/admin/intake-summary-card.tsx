import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ClientAnamnesis } from "@/lib/db/queries/anamnesis";

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span className="text-sm whitespace-pre-line">{value}</span>
    </div>
  );
}

// The handful of intake-questionnaire fields worth having in view without
// opening the full form — health issues, allergies/intolerances, diet
// preferences, meds. Everything else in ClientAnamnesis is detail for the
// full "Vstupní dotazník" page, not a glance-summary.
export function IntakeSummaryCard({
  clientId,
  anamnesis,
}: {
  clientId: string;
  anamnesis: ClientAnamnesis | null;
}) {
  if (!anamnesis?.submittedByClientAt) {
    return (
      <Card elevated>
        <CardHeader>
          <CardTitle>Vyhodnocení vstupního dotazníku</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Klient zatím nevyplnil vstupní dotazník.
          </p>
          <Button
            size="sm"
            variant="outline"
            nativeButton={false}
            render={<Link href={`/admin/clients/${clientId}/anamneza`} />}
          >
            Otevřít dotazník
          </Button>
        </CardContent>
      </Card>
    );
  }

  const healthIssues = [...anamnesis.healthIssues, anamnesis.healthIssuesOther]
    .filter(Boolean)
    .join(", ");
  const dietPreference = [anamnesis.dietDirection, anamnesis.dietDirectionOther]
    .filter(Boolean)
    .join(" – ");

  const rows = [
    healthIssues && { label: "Zdravotní problémy", value: healthIssues },
    anamnesis.allergies && { label: "Alergie", value: anamnesis.allergies },
    anamnesis.intolerances && { label: "Intolerance", value: anamnesis.intolerances },
    dietPreference && { label: "Stravovací preference", value: dietPreference },
    anamnesis.unwantedFoods && { label: "Nechtěné potraviny", value: anamnesis.unwantedFoods },
    anamnesis.medications && { label: "Léky", value: anamnesis.medications },
  ].filter((row): row is { label: string; value: string } => Boolean(row));

  return (
    <Card elevated>
      <CardHeader>
        <CardTitle>Vyhodnocení vstupního dotazníku</CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Klient neuvedl žádné zdravotní problémy, alergie ani stravovací omezení.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {rows.map((row) => (
              <SummaryRow key={row.label} {...row} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
