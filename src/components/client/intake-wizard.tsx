"use client";

import { useRef, useState, useTransition } from "react";

import { submitMyAnamnesis } from "@/app/client/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Eyebrow } from "@/components/ui/eyebrow";
import type { MyAnamnesis } from "@/lib/db/queries/anamnesis";
import { MEAL_ORDER } from "@/lib/nutrition-meal-slugs";

export type IntakeAnswers = {
  sex: string | null;
  birthDate: string | null;
  heightCm: number | null;
  currentWeightKg: number | null;
  waistCm: number | null;
  hipCm: number | null;
  primaryGoal: string | null;
  targetWeightKg: number | null;
  secondaryGoals: string[];
  healthIssues: string[];
  healthIssuesOther: string | null;
  medications: string | null;
  supplements: string | null;
  supplementsMonthlyCostCzk: number | null;
  familyHistoryExists: string | null;
  familyHistoryTypes: string[];
  familyHistoryDetail: string | null;
  allergies: string | null;
  intolerances: string | null;
  dietDirection: string | null;
  dietDirectionOther: string | null;
  pastDiets: string | null;
  pastDietsExperience: string | null;
  workType: string | null;
  shiftWork: string | null;
  sleepTime: string | null;
  wakeTime: string | null;
  sleepQuality: string | null;
  exerciseFrequency: string | null;
  sports: string | null;
  trainingFrequencyPerWeek: number | null;
  mealRegularity: string | null;
  mealTypesPerDay: string[];
  whereEats: string | null;
  eatingOutFrequency: string | null;
  breakfastDescription: string | null;
  morningSnackDescription: string | null;
  lunchDescription: string | null;
  afternoonSnackDescription: string | null;
  dinnerDescription: string | null;
  secondDinnerDescription: string | null;
  desiredMealTypes: string[];
  unwantedFoods: string | null;
  fluidIntakeLiters: number | null;
  coffeeType: string | null;
  coffeeCupsPerDay: number | null;
  alcoholFrequency: string | null;
  smoking: string | null;
  whyNow: string | null;
  commitmentLevel: string | null;
  foundVia: string[];
  additionalNotes: string | null;
};

const EMPTY_ANSWERS: IntakeAnswers = {
  sex: null,
  birthDate: null,
  heightCm: null,
  currentWeightKg: null,
  waistCm: null,
  hipCm: null,
  primaryGoal: null,
  targetWeightKg: null,
  secondaryGoals: [],
  healthIssues: [],
  healthIssuesOther: null,
  medications: null,
  supplements: null,
  supplementsMonthlyCostCzk: null,
  familyHistoryExists: null,
  familyHistoryTypes: [],
  familyHistoryDetail: null,
  allergies: null,
  intolerances: null,
  dietDirection: null,
  dietDirectionOther: null,
  pastDiets: null,
  pastDietsExperience: null,
  workType: null,
  shiftWork: null,
  sleepTime: null,
  wakeTime: null,
  sleepQuality: null,
  exerciseFrequency: null,
  sports: null,
  trainingFrequencyPerWeek: null,
  mealRegularity: null,
  mealTypesPerDay: [],
  whereEats: null,
  eatingOutFrequency: null,
  breakfastDescription: null,
  morningSnackDescription: null,
  lunchDescription: null,
  afternoonSnackDescription: null,
  dinnerDescription: null,
  secondDinnerDescription: null,
  desiredMealTypes: [],
  unwantedFoods: null,
  fluidIntakeLiters: null,
  coffeeType: null,
  coffeeCupsPerDay: null,
  alcoholFrequency: null,
  smoking: null,
  whyNow: null,
  commitmentLevel: null,
  foundVia: [],
  additionalNotes: null,
};

function fromExisting(existing: MyAnamnesis | null): IntakeAnswers {
  if (!existing) return EMPTY_ANSWERS;
  return {
    ...EMPTY_ANSWERS,
    ...existing,
    secondaryGoals: existing.secondaryGoals ?? [],
    healthIssues: existing.healthIssues ?? [],
    familyHistoryTypes: existing.familyHistoryTypes ?? [],
    mealTypesPerDay: existing.mealTypesPerDay ?? [],
    desiredMealTypes: existing.desiredMealTypes ?? [],
    foundVia: existing.foundVia ? existing.foundVia.split(", ").filter(Boolean) : [],
  };
}

const STEP_TITLES = [
  "Základní údaje",
  "Co chceš změnit?",
  "Jak jsi na tom zdravotně?",
  "Dál potřebuju vědět…",
  "Jak vypadá tvůj den?",
  "Jak moc se hýbeš?",
  "Jak jíš během dne?",
  "Teď konkrétně",
  "Káva, alkohol, kouření",
  "Jak moc to chceš?",
];

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium">{children}</p>;
}

function RadioField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string | null;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <div className="flex flex-col gap-2">
      {label && <FieldLabel>{label}</FieldLabel>}
      {/* value stays a defined string ("" when unset) from the first render
          on — Base UI logs a controlled/uncontrolled warning otherwise,
          since `undefined` up front then a real value after the first pick
          reads as switching modes mid-lifetime. */}
      <RadioGroup value={value ?? ""} onValueChange={(v) => onChange(v as string)}>
        {options.map((option) => (
          <Label key={option} className="font-normal">
            <RadioGroupItem value={option} />
            {option}
          </Label>
        ))}
      </RadioGroup>
    </div>
  );
}

function CheckboxGroupField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  options: string[];
}) {
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel>{label}</FieldLabel>
      <div className="flex flex-col gap-2">
        {options.map((option) => (
          <Label key={option} className="font-normal">
            <Checkbox
              checked={value.includes(option)}
              onCheckedChange={(checked) =>
                onChange(
                  checked
                    ? [...value, option]
                    : value.filter((v) => v !== option)
                )
              }
            />
            {option}
          </Label>
        ))}
      </div>
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string | number | null;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel>{label}</FieldLabel>
      <Input
        type={type}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  placeholder = "Napiš všechno – název, dávkování, jak dlouho.",
}: {
  label: string;
  value: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel>{label}</FieldLabel>
      <Textarea
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

const DETAIL_PLACEHOLDER = "Napiš všechno – název, dávkování, jak dlouho.";

// Has to cover the same 5 values the admin-side anamnesis form's dropdown
// offers (src/app/admin/clients/[id]/anamneza/page.tsx) — this used to only
// recognize 3, so a client whose provider had set "rekompozice"/"výkon"
// would see their own radio group render as unselected.
const PRIMARY_GOAL_OPTIONS = [
  { label: "Zhubnout", value: "hubnutí" },
  { label: "Udržet hmotnost", value: "udržení váhy" },
  { label: "Nabrat svalovou hmotu", value: "nárůst hmotnosti" },
  { label: "Rekompozice", value: "rekompozice" },
  { label: "Zlepšit sportovní výkon", value: "výkon" },
];

const HEALTH_ISSUE_OPTIONS = [
  "Cukrovka / diabetes",
  "Vysoký tlak",
  "Vysoký cholesterol",
  "Štítná žláza",
  "Srdce a cévy",
  "Ledviny",
  "Játra",
  "Něco jiného",
];

export function IntakeWizard({
  existing,
  onSubmitted,
}: {
  existing: MyAnamnesis | null;
  onSubmitted?: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<IntakeAnswers>(() => fromExisting(existing));
  const [isPending, startTransition] = useTransition();
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Ano/Ne gates that don't map to their own stored column — the
  // substantive answer lives in the field they reveal (e.g. `medications`),
  // same as the admin-side anamnesis form, which has no separate flags.
  const [hasHealthIssues, setHasHealthIssues] = useState(
    (existing?.healthIssues.length ?? 0) > 0
  );
  const [takesMedication, setTakesMedication] = useState(!!existing?.medications);
  const [takesSupplements, setTakesSupplements] = useState(!!existing?.supplements);
  const [hasFoodAllergies, setHasFoodAllergies] = useState(!!existing?.allergies);
  const [hasIntolerances, setHasIntolerances] = useState(!!existing?.intolerances);
  const [drinksCoffee, setDrinksCoffee] = useState(!!existing?.coffeeType);
  const [diabetesType, setDiabetesType] = useState<string | null>(null);

  function set<K extends keyof IntakeAnswers>(key: K, value: IntakeAnswers[K]) {
    setAnswers((a) => ({ ...a, [key]: value }));
  }

  const isLast = step === STEP_TITLES.length - 1;

  function goNext() {
    setStep((s) => Math.min(s + 1, STEP_TITLES.length - 1));
    scrollRef.current?.scrollTo({ top: 0 });
  }
  function goBack() {
    setStep((s) => Math.max(s - 1, 0));
    scrollRef.current?.scrollTo({ top: 0 });
  }

  function handleSubmit() {
    setSubmitError(null);
    const payload: IntakeAnswers = {
      ...answers,
      healthIssues: diabetesType
        ? [...answers.healthIssues, `Diabetes ${diabetesType}`]
        : answers.healthIssues,
    };
    startTransition(async () => {
      const result = await submitMyAnamnesis(payload);
      if (result?.error) {
        setSubmitError(result.error);
        return;
      }
      onSubmitted?.();
    });
  }

  return (
    // min-h-0 overrides the flex-item default of min-height:auto (sized to
    // content), which is what was silently defeating the overflow-y-auto
    // region below — without it, this column just grows to fit all the
    // step content instead of scrolling within the sheet's bounded height.
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 flex-col gap-2 border-b py-4 pr-12 pl-6">
        <Eyebrow>Něco o mě</Eyebrow>
        <h1 className="text-lg font-medium tracking-tight">
          {STEP_TITLES[step]}
        </h1>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${((step + 1) / STEP_TITLES.length) * 100}%` }}
          />
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-6">
        <div className="flex flex-col gap-6">
          {step === 0 && (
            <>
              <RadioField
                label="Pohlaví"
                value={answers.sex}
                onChange={(v) => set("sex", v)}
                options={["Žena", "Muž", "Jiné"]}
              />
              <TextField
                label="Datum narození"
                type="date"
                value={answers.birthDate}
                onChange={(v) => set("birthDate", v)}
              />
              <TextField
                label="Výška"
                type="number"
                value={answers.heightCm}
                onChange={(v) => set("heightCm", v === "" ? null : Number(v))}
                placeholder="Např. 170 cm"
              />
              <TextField
                label="Hmotnost"
                type="number"
                value={answers.currentWeightKg}
                onChange={(v) => set("currentWeightKg", v === "" ? null : Number(v))}
                placeholder="Např. 70 kg"
              />
              <TextField
                label="Obvod pasu"
                type="number"
                value={answers.waistCm}
                onChange={(v) => set("waistCm", v === "" ? null : Number(v))}
                placeholder="Např. 90 cm"
              />
              <TextField
                label="Obvod boků"
                type="number"
                value={answers.hipCm}
                onChange={(v) => set("hipCm", v === "" ? null : Number(v))}
                placeholder="Např. 102 cm"
              />
            </>
          )}

          {step === 1 && (
            <>
              <RadioField
                label="Co je tvůj hlavní cíl?"
                value={
                  PRIMARY_GOAL_OPTIONS.find((o) => o.value === answers.primaryGoal)
                    ?.label ?? null
                }
                onChange={(v) =>
                  set(
                    "primaryGoal",
                    PRIMARY_GOAL_OPTIONS.find((o) => o.label === v)?.value ?? null
                  )
                }
                options={PRIMARY_GOAL_OPTIONS.map((o) => o.label)}
              />
              {answers.primaryGoal && (
                <div className="rounded-xl bg-muted/50 p-4">
                  <TextField
                    label="Jaká je tvoje cílová hmotnost?"
                    type="number"
                    value={answers.targetWeightKg}
                    onChange={(v) => set("targetWeightKg", v === "" ? null : Number(v))}
                    placeholder="Např. 65 kg"
                  />
                </div>
              )}
              <CheckboxGroupField
                label="Co dalšího chceš zlepšit?"
                value={answers.secondaryGoals}
                onChange={(v) => set("secondaryGoals", v)}
                options={[
                  "Vyšetřit zdravotní problémy",
                  "Snížit léky",
                  "Být víc fit",
                  "Naučit se správně jíst",
                  "Mít více energie",
                ]}
              />
            </>
          )}

          {step === 2 && (
            <>
              <RadioField
                label="Máš nějaké zdravotní problémy?"
                value={hasHealthIssues ? "Ano" : "Ne"}
                onChange={(v) => setHasHealthIssues(v === "Ano")}
                options={["Ano", "Ne"]}
              />
              {hasHealthIssues && (
                <div className="flex flex-col gap-3 rounded-xl bg-muted/50 p-4">
                  <CheckboxGroupField
                    label="Vyber konkrétní problémy"
                    value={answers.healthIssues}
                    onChange={(v) => set("healthIssues", v)}
                    options={HEALTH_ISSUE_OPTIONS}
                  />
                  {answers.healthIssues.includes("Cukrovka / diabetes") && (
                    <div className="ml-6">
                      <RadioField
                        label=""
                        value={diabetesType}
                        onChange={setDiabetesType}
                        options={["1. typ", "2. typ", "Prediabetes"]}
                      />
                    </div>
                  )}
                  {answers.healthIssues.includes("Něco jiného") && (
                    <TextAreaField
                      label="Co konkrétně?"
                      value={answers.healthIssuesOther}
                      onChange={(v) => set("healthIssuesOther", v)}
                    />
                  )}
                </div>
              )}

              <RadioField
                label="Bereš nějaké léky?"
                value={takesMedication ? "Ano" : "Ne"}
                onChange={(v) => setTakesMedication(v === "Ano")}
                options={["Ano", "Ne"]}
              />
              {takesMedication && (
                <div className="rounded-xl bg-muted/50 p-4">
                  <TextAreaField
                    label="Jaké?"
                    value={answers.medications}
                    onChange={(v) => set("medications", v)}
                    placeholder={DETAIL_PLACEHOLDER}
                  />
                </div>
              )}

              <RadioField
                label="Bereš nějaké doplňky stravy?"
                value={takesSupplements ? "Ano" : "Ne"}
                onChange={(v) => setTakesSupplements(v === "Ano")}
                options={["Ano", "Ne"]}
              />
              {takesSupplements && (
                <div className="flex flex-col gap-3 rounded-xl bg-muted/50 p-4">
                  <TextAreaField
                    label="Jaké?"
                    value={answers.supplements}
                    onChange={(v) => set("supplements", v)}
                    placeholder={DETAIL_PLACEHOLDER}
                  />
                  <TextField
                    label="Kolik za ně měsíčně utratíš?"
                    type="number"
                    value={answers.supplementsMonthlyCostCzk}
                    onChange={(v) =>
                      set("supplementsMonthlyCostCzk", v === "" ? null : Number(v))
                    }
                    placeholder="Např. 500 Kč"
                  />
                </div>
              )}

              <RadioField
                label="Máte nějaké zdravotní problémy v rodině?"
                value={
                  answers.familyHistoryExists === "ano"
                    ? "Ano"
                    : answers.familyHistoryExists === "ne"
                      ? "Ne"
                      : answers.familyHistoryExists === "nevim"
                        ? "Nevím"
                        : null
                }
                onChange={(v) =>
                  set(
                    "familyHistoryExists",
                    v === "Ano" ? "ano" : v === "Ne" ? "ne" : "nevim"
                  )
                }
                options={["Ano", "Ne", "Nevím"]}
              />
              {answers.familyHistoryExists === "ano" && (
                <div className="flex flex-col gap-3 rounded-xl bg-muted/50 p-4">
                  <CheckboxGroupField
                    label="Co se vyskytuje?"
                    value={answers.familyHistoryTypes}
                    onChange={(v) => set("familyHistoryTypes", v)}
                    options={[
                      "Nadváha / obezita",
                      "Cukrovka",
                      "Srdeční problémy",
                      "Vysoký tlak",
                      "Vysoký cholesterol",
                    ]}
                  />
                  <TextAreaField
                    label="U koho?"
                    value={answers.familyHistoryDetail}
                    onChange={(v) => set("familyHistoryDetail", v)}
                    placeholder="Např. otec cukrovka 2. typu – od 50 let, atd."
                  />
                </div>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <RadioField
                label="Máš nějaké potravinové alergie?"
                value={hasFoodAllergies ? "Ano" : "Ne"}
                onChange={(v) => setHasFoodAllergies(v === "Ano")}
                options={["Ano", "Ne"]}
              />
              {hasFoodAllergies && (
                <div className="rounded-xl bg-muted/50 p-4">
                  <TextAreaField
                    label="Jaké?"
                    value={answers.allergies}
                    onChange={(v) => set("allergies", v)}
                    placeholder={DETAIL_PLACEHOLDER}
                  />
                </div>
              )}

              <RadioField
                label="Máš nějaké intolerance?"
                value={hasIntolerances ? "Ano" : "Ne"}
                onChange={(v) => setHasIntolerances(v === "Ano")}
                options={["Ano", "Ne"]}
              />
              {hasIntolerances && (
                <div className="rounded-xl bg-muted/50 p-4">
                  <TextAreaField
                    label="Jaké?"
                    value={answers.intolerances}
                    onChange={(v) => set("intolerances", v)}
                    placeholder={DETAIL_PLACEHOLDER}
                  />
                </div>
              )}

              <RadioField
                label="Držíš nějaký výživový směr?"
                value={answers.dietDirection}
                onChange={(v) => set("dietDirection", v)}
                options={["Ne", "Vegetariánství", "Veganství", "Low-carb/keto", "Jiný"]}
              />
              {answers.dietDirection === "Jiný" && (
                <div className="rounded-xl bg-muted/50 p-4">
                  <TextAreaField
                    label="Jaký?"
                    value={answers.dietDirectionOther}
                    onChange={(v) => set("dietDirectionOther", v)}
                    placeholder={DETAIL_PLACEHOLDER}
                  />
                </div>
              )}

              <RadioField
                label="Zkoušel/a jsi v minulosti nějakou dietu?"
                value={answers.pastDiets}
                onChange={(v) => set("pastDiets", v)}
                options={["Nikdy", "Jednou nebo dvakrát", "Několikrát", "Mnohokrát"]}
              />
              {answers.pastDiets && answers.pastDiets !== "Nikdy" && (
                <div className="rounded-xl bg-muted/50 p-4">
                  <TextAreaField
                    label="A jaké byly zkušenosti?"
                    value={answers.pastDietsExperience}
                    onChange={(v) => set("pastDietsExperience", v)}
                    placeholder={DETAIL_PLACEHOLDER}
                  />
                </div>
              )}
            </>
          )}

          {step === 4 && (
            <>
              <RadioField
                label="Typ práce"
                value={answers.workType}
                onChange={(v) => set("workType", v)}
                options={["Sedavá (kancelář)", "Lehká aktivita", "Středně náročná", "Fyzicky náročná"]}
              />
              <RadioField
                label="Pracuješ na směny?"
                value={answers.shiftWork}
                onChange={(v) => set("shiftWork", v)}
                options={["Ne, pravidelně", "Ano – denní/noční", "Ano – třísměnný provoz"]}
              />
              <div className="flex gap-4">
                <div className="flex-1">
                  <TextField
                    label="Kdy chodíš spát?"
                    type="time"
                    value={answers.sleepTime}
                    onChange={(v) => set("sleepTime", v)}
                  />
                </div>
                <div className="flex-1">
                  <TextField
                    label="Kdy vstáváš?"
                    type="time"
                    value={answers.wakeTime}
                    onChange={(v) => set("wakeTime", v)}
                  />
                </div>
              </div>
              <RadioField
                label="Jak spíš?"
                value={answers.sleepQuality}
                onChange={(v) => set("sleepQuality", v)}
                options={["Výborně", "Dobře", "Špatně"]}
              />
            </>
          )}

          {step === 5 && (
            <>
              <RadioField
                label="Sportuješ?"
                value={answers.exerciseFrequency}
                onChange={(v) => set("exerciseFrequency", v)}
                options={["Ne", "Občas", "Pravidelně"]}
              />
              {answers.exerciseFrequency && answers.exerciseFrequency !== "Ne" && (
                <div className="flex flex-col gap-3 rounded-xl bg-muted/50 p-4">
                  <TextAreaField
                    label="Jaké aktivity děláš?"
                    value={answers.sports}
                    onChange={(v) => set("sports", v)}
                    placeholder={DETAIL_PLACEHOLDER}
                  />
                  <RadioField
                    label="Kolikrát týdně se hýbeš?"
                    value={
                      answers.trainingFrequencyPerWeek === null
                        ? null
                        : answers.trainingFrequencyPerWeek === 0
                          ? "Méně než 1x"
                          : answers.trainingFrequencyPerWeek <= 2
                            ? "1–2x"
                            : answers.trainingFrequencyPerWeek <= 4
                              ? "3–4x"
                              : "5x a víc"
                    }
                    onChange={(v) =>
                      set(
                        "trainingFrequencyPerWeek",
                        v === "Méně než 1x" ? 0 : v === "1–2x" ? 1 : v === "3–4x" ? 3 : 5
                      )
                    }
                    options={["Méně než 1x", "1–2x", "3–4x", "5x a víc"]}
                  />
                </div>
              )}
            </>
          )}

          {step === 6 && (
            <>
              <RadioField
                label="Jíš pravidelně?"
                value={answers.mealRegularity}
                onChange={(v) => set("mealRegularity", v)}
                options={["Ano, pravidelně", "Většinou", "Někdy ano, někdy ne", "Ne, vůbec"]}
              />
              <CheckboxGroupField
                label="Která jídla během dne jíš?"
                value={answers.mealTypesPerDay}
                onChange={(v) => set("mealTypesPerDay", v)}
                options={MEAL_ORDER}
              />
              <RadioField
                label="Kde se stravuješ?"
                value={answers.whereEats}
                onChange={(v) => set("whereEats", v)}
                options={["Hlavně si vařím doma", "V práci v jídelně/kantýně", "V restauracích", "Kombinuji"]}
              />
              {answers.whereEats === "Kombinuji" && (
                <div className="rounded-xl bg-muted/50 p-4">
                  <RadioField
                    label="Jak často jíš venku?"
                    value={answers.eatingOutFrequency}
                    onChange={(v) => set("eatingOutFrequency", v)}
                    options={["Výjimečně", "1–2x týdně", "3–4x týdně", "Skoro denně"]}
                  />
                </div>
              )}
            </>
          )}

          {step === 7 && (
            <>
              <TextAreaField label="Snídaně" value={answers.breakfastDescription} onChange={(v) => set("breakfastDescription", v)} placeholder={DETAIL_PLACEHOLDER} />
              <TextAreaField label="Dopolední svačina" value={answers.morningSnackDescription} onChange={(v) => set("morningSnackDescription", v)} placeholder={DETAIL_PLACEHOLDER} />
              <TextAreaField label="Oběd" value={answers.lunchDescription} onChange={(v) => set("lunchDescription", v)} placeholder={DETAIL_PLACEHOLDER} />
              <TextAreaField label="Odpolední svačina" value={answers.afternoonSnackDescription} onChange={(v) => set("afternoonSnackDescription", v)} placeholder={DETAIL_PLACEHOLDER} />
              <TextAreaField label="Večeře" value={answers.dinnerDescription} onChange={(v) => set("dinnerDescription", v)} placeholder={DETAIL_PLACEHOLDER} />
              <TextAreaField label="Druhá večeře" value={answers.secondDinnerDescription} onChange={(v) => set("secondDinnerDescription", v)} placeholder={DETAIL_PLACEHOLDER} />
              <CheckboxGroupField
                label="Která jídla bys chtěl/a mít zařazené v jídelníčku?"
                value={answers.desiredMealTypes}
                onChange={(v) => set("desiredMealTypes", v)}
                options={MEAL_ORDER}
              />
              <TextAreaField label="Co NECHCEŠ mít v jídelníčku?" value={answers.unwantedFoods} onChange={(v) => set("unwantedFoods", v)} placeholder={DETAIL_PLACEHOLDER} />
            </>
          )}

          {step === 8 && (
            <>
              <TextField
                label="Kolik litrů tekutin denně piješ?"
                type="number"
                value={answers.fluidIntakeLiters}
                onChange={(v) => set("fluidIntakeLiters", v === "" ? null : Number(v))}
                placeholder="Např. 2,5"
              />
              <RadioField
                label="Piješ kávu?"
                value={drinksCoffee ? "Ano" : "Ne"}
                onChange={(v) => setDrinksCoffee(v === "Ano")}
                options={["Ano", "Ne"]}
              />
              {drinksCoffee && (
                <div className="flex flex-col gap-3 rounded-xl bg-muted/50 p-4">
                  <TextField
                    label="Jakou kávu?"
                    value={answers.coffeeType}
                    onChange={(v) => set("coffeeType", v)}
                    placeholder="Např. espresso, filtrovaná…"
                  />
                  <RadioField
                    label="Kolik denně?"
                    value={
                      answers.coffeeCupsPerDay === null
                        ? null
                        : answers.coffeeCupsPerDay === 1
                          ? "1"
                          : answers.coffeeCupsPerDay <= 3
                            ? "2–3"
                            : answers.coffeeCupsPerDay <= 5
                              ? "4–5"
                              : "6+"
                    }
                    onChange={(v) =>
                      set(
                        "coffeeCupsPerDay",
                        v === "1" ? 1 : v === "2–3" ? 2 : v === "4–5" ? 4 : 6
                      )
                    }
                    options={["1", "2–3", "4–5", "6+"]}
                  />
                </div>
              )}
              <RadioField
                label="Jak často piješ alkohol?"
                value={answers.alcoholFrequency}
                onChange={(v) => set("alcoholFrequency", v)}
                options={["Nepiju alkohol", "Výjimečně", "1–2x měsíčně", "1–2x týdně", "3–4x týdně", "Skoro denně"]}
              />
              <RadioField
                label="Kouříš?"
                value={answers.smoking}
                onChange={(v) => set("smoking", v)}
                options={["Ano", "Přestal/a jsem", "Ne"]}
              />
            </>
          )}

          {step === 9 && (
            <>
              <TextAreaField
                label="Proč to chceš změnit?"
                value={answers.whyNow}
                onChange={(v) => set("whyNow", v)}
                placeholder="Co je tvoje hlavní motivace? Proč právě teď?"
              />
              <RadioField
                label="Jak moc jsi odhodlaný/á?"
                value={answers.commitmentLevel}
                onChange={(v) => set("commitmentLevel", v)}
                options={[
                  "100% – udělám cokoliv",
                  "Hodně – jsem připravený/á makat",
                  "Středně – uvidíme, jak to půjde",
                  "Chci to zkusit",
                ]}
              />
              <TextAreaField
                label="Co dalšího bychom měli vědět?"
                value={answers.additionalNotes}
                onChange={(v) => set("additionalNotes", v)}
                placeholder="Cokoliv…"
              />
              <CheckboxGroupField
                label="Odkud ses o nás dozvěděl/a?"
                value={answers.foundVia}
                onChange={(v) => set("foundVia", v)}
                options={["Instagram", "Facebook", "Web", "Od kamarádů/známých", "Reklama", "Jinde"]}
              />
            </>
          )}

          {submitError && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {submitError}
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 justify-between border-t px-6 py-4">
        <Button type="button" size="xl" variant="outline" onClick={goBack} disabled={step === 0}>
          Zpět
        </Button>
        {isLast ? (
          <Button type="button" size="xl" onClick={handleSubmit} disabled={isPending}>
            {isPending ? "Odesílám…" : "Odeslat"}
          </Button>
        ) : (
          <Button type="button" size="xl" onClick={goNext}>
            Další
          </Button>
        )}
      </div>
    </div>
  );
}
