import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { saveClientAnamnesis } from "@/app/admin/clients/[id]/anamneza/actions";
import { ErrorBanner } from "@/components/admin/error-banner";
import { FormSelect } from "@/components/admin/form-select";
import { SaveButton } from "@/components/admin/save-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { getClientAnamnesis, getClientGoalHistory } from "@/lib/db/queries/anamnesis";
import { getClientWithAssignments } from "@/lib/db/queries/clients";
import { pairGoalHistory } from "@/lib/goal";
import { MEAL_ORDER } from "@/lib/nutrition-meal-slugs";

// Includes both the original admin-authored options and the ones offered
// by the client-facing "Něco o mě" wizard (notification-center drawer) — a
// client's own answers use the wizard's wording, so this list has to cover
// both or their checkboxes would render as unmatched/blank here.
const SECONDARY_GOALS = [
  "Vyšetřit zdravotní problémy",
  "Snížit léky",
  "Být víc fit",
  "Naučit se správně jíst",
  "Mít více energie",
  "Zlepšení kondice",
  "Nárůst svalové hmoty",
  "Zlepšení vztahu k jídlu",
  "Zlepšení spánku",
  "Snížení stresu",
  "Zlepšení energie",
  "Zdravotní důvody",
];

const HEALTH_ISSUES = [
  "Cukrovka / diabetes",
  "Vysoký tlak",
  "Vysoký cholesterol",
  "Štítná žláza",
  "Srdce a cévy",
  "Ledviny",
  "Játra",
  "Diabetes",
  "Vysoký krevní tlak",
  "Problémy se štítnou žlázou",
  "Problémy s klouby / zády",
  "Trávicí obtíže",
  "Srdečně-cévní onemocnění",
];

const FAMILY_HISTORY_TYPES = [
  "Nadváha / obezita",
  "Cukrovka",
  "Srdeční problémy",
  "Vysoký tlak",
  "Vysoký cholesterol",
  "Diabetes",
  "Obezita",
  "Srdečně-cévní onemocnění",
  "Vysoký krevní tlak",
  "Rakovina",
];

// Shared with the "Historie změn cíle" list below (old→new labels) so the
// select options and the history labels can never drift apart.
const PRIMARY_GOAL_OPTIONS = [
  { value: "hubnutí", label: "Hubnutí" },
  { value: "nárůst hmotnosti", label: "Nárůst hmotnosti" },
  { value: "udržení váhy", label: "Udržení hmotnosti" },
  { value: "rekompozice", label: "Rekompozice" },
  { value: "výkon", label: "Sportovní výkon" },
];

const GOAL_LABELS: Record<string, string> = Object.fromEntries(
  PRIMARY_GOAL_OPTIONS.map((option) => [option.value, option.label])
);

function formatGoalDate(iso: string) {
  return new Date(iso).toLocaleDateString("cs-CZ", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

function CheckboxGroup({
  name,
  options,
  selected,
}: {
  name: string;
  options: string[];
  selected: string[];
}) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      {options.map((option) => (
        <label key={option} className="flex items-center gap-1.5 text-sm">
          <input
            type="checkbox"
            name={name}
            value={option}
            defaultChecked={selected.includes(option)}
            className="size-4 rounded border-input accent-[var(--primary)]"
          />
          {option}
        </label>
      ))}
    </div>
  );
}

export default async function ClientAnamnesisPage({
  params,
  searchParams,
}: PageProps<"/admin/clients/[id]/anamneza">) {
  const { id } = await params;
  const { saved } = await searchParams;
  const provider = await getCurrentProvider();

  const result = await getClientWithAssignments(id, provider.id);
  if (!result) notFound();
  const { client } = result;

  const [a, goalHistory] = await Promise.all([
    getClientAnamnesis(id),
    getClientGoalHistory(id),
  ]);
  const action = saveClientAnamnesis.bind(null, id);
  const goalTransitions = pairGoalHistory(
    { primaryGoal: a?.primaryGoal ?? null, targetWeightKg: a?.targetWeightKg ?? null },
    goalHistory
  );

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div>
        <Link
          href={`/admin/clients/${id}`}
          className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          {client.name}
        </Link>
        <div className="mt-2 flex items-center gap-3">
          <h1 className="text-2xl font-medium tracking-tight">
            Vstupní dotazník
          </h1>
          {a?.submittedByClientAt && (
            <Badge variant="outline">
              vyplnil klient{" "}
              {new Date(a.submittedByClientAt).toLocaleDateString("cs-CZ", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </Badge>
          )}
        </div>
      </div>

      <ErrorBanner />
      {saved === "1" && (
        <p className="rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">
          Uloženo.
        </p>
      )}

      <form action={action} className="flex flex-col gap-6">
        <Card elevated>
          <CardHeader>
            <CardTitle>Základní údaje</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <Field label="Datum narození" htmlFor="birthDate">
              <Input id="birthDate" name="birthDate" type="date" defaultValue={a?.birthDate ?? ""} />
            </Field>
            <Field label="Pohlaví">
              <FormSelect
                name="sex"
                placeholder="Vyberte"
                defaultValue={a?.sex ?? undefined}
                options={[
                  { value: "žena", label: "Žena" },
                  { value: "muž", label: "Muž" },
                  { value: "jiné", label: "Jiné" },
                ]}
              />
            </Field>
            <Field label="Výška" htmlFor="heightCm">
              <Input id="heightCm" name="heightCm" type="number" min="0" defaultValue={a?.heightCm ?? ""} placeholder="cm" />
            </Field>
            <Field label="Aktuální hmotnost" htmlFor="currentWeightKg">
              <Input id="currentWeightKg" name="currentWeightKg" type="number" min="0" step="0.1" defaultValue={a?.currentWeightKg ?? ""} placeholder="kg" />
            </Field>
            <Field label="Obvod pasu" htmlFor="waistCm">
              <Input id="waistCm" name="waistCm" type="number" min="0" step="0.1" defaultValue={a?.waistCm ?? ""} placeholder="cm" />
            </Field>
            <Field label="Obvod boků" htmlFor="hipCm">
              <Input id="hipCm" name="hipCm" type="number" min="0" step="0.1" defaultValue={a?.hipCm ?? ""} placeholder="cm" />
            </Field>
          </CardContent>
        </Card>

        <Card elevated>
          <CardHeader>
            <CardTitle>Cíle</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Primární cíl">
                <FormSelect
                  name="primaryGoal"
                  placeholder="Vyberte"
                  defaultValue={a?.primaryGoal ?? undefined}
                  options={PRIMARY_GOAL_OPTIONS}
                />
              </Field>
              <Field label="Cílová hmotnost" htmlFor="targetWeightKg">
                <Input id="targetWeightKg" name="targetWeightKg" type="number" min="0" step="0.1" defaultValue={a?.targetWeightKg ?? ""} placeholder="kg" />
              </Field>
            </div>
            <Field label="Doplňkové cíle">
              <CheckboxGroup name="secondaryGoals" options={SECONDARY_GOALS} selected={a?.secondaryGoals ?? []} />
            </Field>
            <Field label="Poznámka ke změně cíle (nepovinné)" htmlFor="goalChangeNote">
              <Input
                id="goalChangeNote"
                name="goalChangeNote"
                placeholder="např. dosažení cílové hmotnosti, přechod na udržovací fázi"
              />
              <span className="text-xs text-muted-foreground">
                Uloží se jen pokud se cíl (primární cíl nebo cílová hmotnost) při tomto uložení skutečně změní.
              </span>
            </Field>

            {goalTransitions.length > 0 && (
              <Collapsible>
                <CollapsibleTrigger
                  render={
                    <Button type="button" variant="ghost" size="sm" className="w-fit" />
                  }
                >
                  Historie změn cíle ({goalTransitions.length})
                </CollapsibleTrigger>
                <CollapsiblePanel>
                  <div className="flex flex-col gap-2 pt-2">
                    {goalTransitions.map((t, i) => (
                      <div
                        key={i}
                        className="flex flex-col gap-1 rounded-lg bg-muted/50 px-3 py-2 text-sm"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline">
                            {t.changedBy === "admin" ? "Ty" : "Klient"}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatGoalDate(t.createdAt)}
                          </span>
                        </div>
                        <span>
                          {(GOAL_LABELS[t.from.primaryGoal ?? ""] ?? "—")} →{" "}
                          {(GOAL_LABELS[t.to.primaryGoal ?? ""] ?? "—")}
                          {t.from.targetWeightKg !== t.to.targetWeightKg && (
                            <>
                              {" "}
                              · {t.from.targetWeightKg ?? "—"} kg →{" "}
                              {t.to.targetWeightKg ?? "—"} kg
                            </>
                          )}
                        </span>
                        {t.note && (
                          <span className="text-xs text-muted-foreground">{t.note}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </CollapsiblePanel>
              </Collapsible>
            )}
          </CardContent>
        </Card>

        <Card elevated>
          <CardHeader>
            <CardTitle>Zdravotní stav</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Field label="Zdravotní problémy">
              <CheckboxGroup name="healthIssues" options={HEALTH_ISSUES} selected={a?.healthIssues ?? []} />
            </Field>
            <Field label="Jiné zdravotní problémy" htmlFor="healthIssuesOther">
              <Textarea id="healthIssuesOther" name="healthIssuesOther" defaultValue={a?.healthIssuesOther ?? ""} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Léky" htmlFor="medications">
                <Textarea id="medications" name="medications" defaultValue={a?.medications ?? ""} />
              </Field>
              <Field label="Doplňky stravy" htmlFor="supplements">
                <Textarea id="supplements" name="supplements" defaultValue={a?.supplements ?? ""} />
              </Field>
            </div>
            <Field label="Měsíční náklady na doplňky" htmlFor="supplementsMonthlyCostCzk">
              <Input id="supplementsMonthlyCostCzk" name="supplementsMonthlyCostCzk" type="number" min="0" defaultValue={a?.supplementsMonthlyCostCzk ?? ""} placeholder="Kč" />
            </Field>
          </CardContent>
        </Card>

        <Card elevated>
          <CardHeader>
            <CardTitle>Rodinná anamnéza</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Field label="Vyskytuje se v rodině závažnější zdravotní historie?">
              <FormSelect
                name="familyHistoryExists"
                placeholder="Vyberte"
                defaultValue={a?.familyHistoryExists ?? undefined}
                options={[
                  { value: "ano", label: "Ano" },
                  { value: "ne", label: "Ne" },
                  { value: "nevim", label: "Nevím" },
                ]}
              />
            </Field>
            <Field label="Typy">
              <CheckboxGroup name="familyHistoryTypes" options={FAMILY_HISTORY_TYPES} selected={a?.familyHistoryTypes ?? []} />
            </Field>
            <Field label="Detail" htmlFor="familyHistoryDetail">
              <Textarea id="familyHistoryDetail" name="familyHistoryDetail" defaultValue={a?.familyHistoryDetail ?? ""} />
            </Field>
          </CardContent>
        </Card>

        <Card elevated>
          <CardHeader>
            <CardTitle>Stravování</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Alergie" htmlFor="allergies">
                <Input id="allergies" name="allergies" defaultValue={a?.allergies ?? ""} />
              </Field>
              <Field label="Intolerance" htmlFor="intolerances">
                <Input id="intolerances" name="intolerances" defaultValue={a?.intolerances ?? ""} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Směr stravování" htmlFor="dietDirection">
                <Input id="dietDirection" name="dietDirection" placeholder="např. bez omezení, vegetariánství…" defaultValue={a?.dietDirection ?? ""} />
              </Field>
              <Field label="Jiné (upřesnění)" htmlFor="dietDirectionOther">
                <Input id="dietDirectionOther" name="dietDirectionOther" defaultValue={a?.dietDirectionOther ?? ""} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Minulé diety" htmlFor="pastDiets">
                <Textarea id="pastDiets" name="pastDiets" defaultValue={a?.pastDiets ?? ""} />
              </Field>
              <Field label="Zkušenost s nimi" htmlFor="pastDietsExperience">
                <Textarea id="pastDietsExperience" name="pastDietsExperience" defaultValue={a?.pastDietsExperience ?? ""} />
              </Field>
            </div>
          </CardContent>
        </Card>

        <Card elevated>
          <CardHeader>
            <CardTitle>Životní styl</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <Field label="Typ práce" htmlFor="workType">
              <Input id="workType" name="workType" placeholder="např. sedavá, fyzická…" defaultValue={a?.workType ?? ""} />
            </Field>
            <Field label="Směnnost" htmlFor="shiftWork">
              <Input id="shiftWork" name="shiftWork" defaultValue={a?.shiftWork ?? ""} />
            </Field>
            <Field label="Čas usínání" htmlFor="sleepTime">
              <Input id="sleepTime" name="sleepTime" type="time" defaultValue={a?.sleepTime ?? ""} />
            </Field>
            <Field label="Čas vstávání" htmlFor="wakeTime">
              <Input id="wakeTime" name="wakeTime" type="time" defaultValue={a?.wakeTime ?? ""} />
            </Field>
            <Field label="Kvalita spánku" htmlFor="sleepQuality">
              <Input id="sleepQuality" name="sleepQuality" defaultValue={a?.sleepQuality ?? ""} />
            </Field>
            <Field label="Frekvence sportu" htmlFor="exerciseFrequency">
              <Input id="exerciseFrequency" name="exerciseFrequency" defaultValue={a?.exerciseFrequency ?? ""} />
            </Field>
            <Field label="Jaké sporty" htmlFor="sports">
              <Input id="sports" name="sports" defaultValue={a?.sports ?? ""} />
            </Field>
            <Field label="Frekvence cvičení / týden" htmlFor="trainingFrequencyPerWeek">
              <Input id="trainingFrequencyPerWeek" name="trainingFrequencyPerWeek" type="number" min="0" defaultValue={a?.trainingFrequencyPerWeek ?? ""} />
            </Field>
          </CardContent>
        </Card>

        <Card elevated>
          <CardHeader>
            <CardTitle>Stravovací návyky</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Field label="Pravidelnost jídla" htmlFor="mealRegularity">
              <Input id="mealRegularity" name="mealRegularity" defaultValue={a?.mealRegularity ?? ""} />
            </Field>
            <Field label="Typy jídel za den">
              <CheckboxGroup name="mealTypesPerDay" options={MEAL_ORDER} selected={a?.mealTypesPerDay ?? []} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Kde jí" htmlFor="whereEats">
                <Input id="whereEats" name="whereEats" defaultValue={a?.whereEats ?? ""} />
              </Field>
              <Field label="Frekvence jídla venku" htmlFor="eatingOutFrequency">
                <Input id="eatingOutFrequency" name="eatingOutFrequency" defaultValue={a?.eatingOutFrequency ?? ""} />
              </Field>
            </div>
          </CardContent>
        </Card>

        <Card elevated>
          <CardHeader>
            <CardTitle>Popis jídel</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <Field label="Snídaně" htmlFor="breakfastDescription">
              <Textarea id="breakfastDescription" name="breakfastDescription" defaultValue={a?.breakfastDescription ?? ""} />
            </Field>
            <Field label="Dopolední svačina" htmlFor="morningSnackDescription">
              <Textarea id="morningSnackDescription" name="morningSnackDescription" defaultValue={a?.morningSnackDescription ?? ""} />
            </Field>
            <Field label="Oběd" htmlFor="lunchDescription">
              <Textarea id="lunchDescription" name="lunchDescription" defaultValue={a?.lunchDescription ?? ""} />
            </Field>
            <Field label="Odpolední svačina" htmlFor="afternoonSnackDescription">
              <Textarea id="afternoonSnackDescription" name="afternoonSnackDescription" defaultValue={a?.afternoonSnackDescription ?? ""} />
            </Field>
            <Field label="Večeře" htmlFor="dinnerDescription">
              <Textarea id="dinnerDescription" name="dinnerDescription" defaultValue={a?.dinnerDescription ?? ""} />
            </Field>
            <Field label="Druhá večeře" htmlFor="secondDinnerDescription">
              <Textarea id="secondDinnerDescription" name="secondDinnerDescription" defaultValue={a?.secondDinnerDescription ?? ""} />
            </Field>
            <div className="col-span-2">
              <Field label="Jídla, která chce mít v jídelníčku">
                <CheckboxGroup name="desiredMealTypes" options={MEAL_ORDER} selected={a?.desiredMealTypes ?? []} />
              </Field>
            </div>
            <div className="col-span-2">
              <Field label="Nechtěné potraviny" htmlFor="unwantedFoods">
                <Textarea id="unwantedFoods" name="unwantedFoods" defaultValue={a?.unwantedFoods ?? ""} />
              </Field>
            </div>
          </CardContent>
        </Card>

        <Card elevated>
          <CardHeader>
            <CardTitle>Zvyky</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <Field label="Příjem tekutin" htmlFor="fluidIntakeLiters">
              <Input id="fluidIntakeLiters" name="fluidIntakeLiters" type="number" min="0" step="0.1" defaultValue={a?.fluidIntakeLiters ?? ""} placeholder="l" />
            </Field>
            <Field label="Typ kávy" htmlFor="coffeeType">
              <Input id="coffeeType" name="coffeeType" defaultValue={a?.coffeeType ?? ""} />
            </Field>
            <Field label="Počet šálků / den" htmlFor="coffeeCupsPerDay">
              <Input id="coffeeCupsPerDay" name="coffeeCupsPerDay" type="number" min="0" defaultValue={a?.coffeeCupsPerDay ?? ""} />
            </Field>
            <Field label="Frekvence alkoholu" htmlFor="alcoholFrequency">
              <Input id="alcoholFrequency" name="alcoholFrequency" defaultValue={a?.alcoholFrequency ?? ""} />
            </Field>
            <Field label="Kouření" htmlFor="smoking">
              <Input id="smoking" name="smoking" defaultValue={a?.smoking ?? ""} />
            </Field>
          </CardContent>
        </Card>

        <Card elevated>
          <CardHeader>
            <CardTitle>Motivace</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Field label="Proč teď" htmlFor="whyNow">
              <Textarea id="whyNow" name="whyNow" defaultValue={a?.whyNow ?? ""} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Míra odhodlání" htmlFor="commitmentLevel">
                <Input id="commitmentLevel" name="commitmentLevel" defaultValue={a?.commitmentLevel ?? ""} />
              </Field>
              <Field label="Odkud se dozvěděl(a)" htmlFor="foundVia">
                <Input id="foundVia" name="foundVia" defaultValue={a?.foundVia ?? ""} />
              </Field>
            </div>
            <Field label="Cokoliv dalšího" htmlFor="additionalNotes">
              <Textarea id="additionalNotes" name="additionalNotes" defaultValue={a?.additionalNotes ?? ""} />
            </Field>
          </CardContent>
        </Card>

        <Card elevated>
          <CardHeader>
            <CardTitle>Poznámky (jen pro tebe)</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              name="adminNotes"
              defaultValue={a?.adminNotes ?? ""}
              placeholder="Klientovi se nezobrazí."
              rows={4}
            />
          </CardContent>
        </Card>

        <div>
          <SaveButton>Uložit dotazník</SaveButton>
        </div>
      </form>
    </div>
  );
}
