"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Clock,
  Coffee,
  Flame,
  Footprints,
  HeartPulse,
  Salad,
  Target,
  User,
  Utensils,
  Wheat,
} from "lucide-react";

import { saveMyAnamnesisDraft, submitMyAnamnesis } from "@/app/client/actions";
import { Button } from "@/design-system/atoms/button";
import { Checkbox } from "@/design-system/atoms/checkbox";
import { Input } from "@/design-system/atoms/input";
import { Label } from "@/design-system/atoms/label";
import { RadioGroup, RadioGroupItem } from "@/design-system/molecules/radio-group";
import { Textarea } from "@/design-system/atoms/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/design-system/molecules/select";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { Stepper } from "@/design-system/molecules/stepper";
import { DatePickerField } from "@/design-system/molecules/date-picker-field";
import type { MyAnamnesis } from "@/lib/db/queries/anamnesis";
import { MEAL_ORDER } from "@/lib/nutrition-meal-slugs";
import { Alert } from "@/design-system/molecules/alert";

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
  sleepIssues: string | null;
  exerciseFrequency: string | null;
  sports: string | null;
  trainingFrequencyPerWeek: number | null;
  mealRegularity: string | null;
  mealTypesPerDay: string[];
  whereEats: string[];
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
  sleepIssues: null,
  exerciseFrequency: null,
  sports: null,
  trainingFrequencyPerWeek: null,
  mealRegularity: null,
  mealTypesPerDay: [],
  whereEats: [],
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
    whereEats: existing.whereEats ? existing.whereEats.split(", ").filter(Boolean) : [],
    desiredMealTypes: existing.desiredMealTypes ?? [],
    foundVia: existing.foundVia ? existing.foundVia.split(", ").filter(Boolean) : [],
  };
}

// Where the wizard opens — a client who filled in a few steps, saved a
// draft (every "Další" writes one), and came back later used to always
// land back on "Základní údaje" even though their
// answers were still there underneath, which reads exactly like having
// lost everything. Walks the same rules isStepValid uses below, stopping
// at the first step that isn't actually complete yet, so a resumed
// client picks up where they left off. Mirrors isStepValid's cases
// exactly, minus its tri-state "=== null" checks — those exist so the
// *live* Ano/Ne radios don't default to "Ne" before anyone has clicked
// one, but stored data is never in that in-between state to begin with
// (a gate here is only ever derived as true or false from what's
// actually on the row), so there's nothing to re-check.
function computeResumeStep(existing: MyAnamnesis | null): number {
  const answers = fromExisting(existing);
  const hasHealthIssues = answers.healthIssues.length > 0;
  const takesMedication = !!answers.medications;
  const takesSupplements = !!answers.supplements;
  const hasFoodAllergies = !!answers.allergies;
  const hasIntolerances = !!answers.intolerances;

  function valid(s: number): boolean {
    switch (s) {
      case 0:
        return (
          !!answers.sex &&
          !!answers.birthDate &&
          answers.heightCm != null &&
          answers.currentWeightKg != null
        );
      case 1: {
        if (!answers.primaryGoal) return false;
        const needsTarget =
          answers.primaryGoal === "hubnutí" || answers.primaryGoal === "nárůst hmotnosti";
        return !needsTarget || answers.targetWeightKg != null;
      }
      case 2: {
        if (hasHealthIssues && answers.healthIssues.length === 0) return false;
        // diabetesType itself is never persisted by the draft save (only
        // merged into healthIssues on final submit), so a stored "Cukrovka
        // / diabetes" with no further detail always re-asks this one —
        // same trade-off as the Ano/Ne gates above, just for this field.
        if (answers.healthIssues.includes("Cukrovka / diabetes")) return false;
        if (answers.healthIssues.includes("Něco jiného") && !answers.healthIssuesOther) {
          return false;
        }
        if (takesMedication && !answers.medications) return false;
        if (takesSupplements && !answers.supplements) return false;
        if (!answers.familyHistoryExists) return false;
        if (
          answers.familyHistoryExists === "ano" &&
          answers.familyHistoryTypes.length === 0
        ) {
          return false;
        }
        return true;
      }
      case 3: {
        if (hasFoodAllergies && !answers.allergies) return false;
        if (hasIntolerances && !answers.intolerances) return false;
        if (!answers.dietDirection) return false;
        if (answers.dietDirection === "Jiný" && !answers.dietDirectionOther) return false;
        return true;
      }
      case 4:
        return !!answers.workType && !!answers.sleepTime && !!answers.wakeTime;
      case 5: {
        if (!answers.exerciseFrequency) return false;
        if (answers.exerciseFrequency !== "Ne") {
          if (!answers.sports) return false;
          if (answers.trainingFrequencyPerWeek == null) return false;
        }
        return true;
      }
      case 6: {
        if (!answers.mealRegularity) return false;
        if (answers.mealTypesPerDay.length === 0) return false;
        if (answers.whereEats.length === 0) return false;
        if (answers.whereEats.includes("V restauracích") && !answers.eatingOutFrequency) {
          return false;
        }
        return true;
      }
      case 7:
        return answers.desiredMealTypes.length > 0;
      case 8:
        return answers.fluidIntakeLiters != null;
      default:
        return true;
    }
  }

  for (let s = 0; s < STEP_TITLES.length - 1; s++) {
    if (!valid(s)) return s;
  }
  return STEP_TITLES.length - 1;
}

// Birth years offered by the date picker's year dropdown.
const BIRTH_YEAR_TO = new Date().getFullYear() - 12;
const BIRTH_YEAR_FROM = BIRTH_YEAR_TO - 88;

// One icon per step, for the Stepper beside the form (same order as
// STEP_TITLES below).
const STEP_ICONS = [
  <User key="0" />,
  <Target key="1" />,
  <HeartPulse key="2" />,
  <Wheat key="3" />,
  <Clock key="4" />,
  <Footprints key="5" />,
  <Utensils key="6" />,
  <Salad key="7" />,
  <Coffee key="8" />,
  <Flame key="9" />,
];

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

// `required` is purely a visual marker here (red asterisk) — the actual
// gate is isStepValid below, computed from the same `answers`/gate state
// these fields write to, not from anything on the <input> itself (there's
// no real <form> per step for native HTML validation to attach to, see
// goNext's own comment).
function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <p className="text-sm font-medium">
      {children}
      {required && <span className="text-destructive"> *</span>}
    </p>
  );
}

function RadioField({
  label,
  value,
  onChange,
  options,
  required,
}: {
  label: string;
  value: string | null;
  onChange: (value: string) => void;
  options: string[];
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      {label && <FieldLabel required={required}>{label}</FieldLabel>}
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
  required,
}: {
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  options: string[];
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel required={required}>{label}</FieldLabel>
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
  required,
}: {
  label: string;
  value: string | number | null;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel required={required}>{label}</FieldLabel>
      <Input
        type={type}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

// A choice from a few options in one field, for when a radio list next to a
// text input would sit badly (Pohlaví beside Datum narození).
function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
  required,
}: {
  label: string;
  value: string | null;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  required?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel required={required}>
        <label htmlFor={id}>{label}</label>
      </FieldLabel>
      <Select value={value ?? null} onValueChange={(v) => v && onChange(v)}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  placeholder = "Napiš všechno: název, dávkování, jak dlouho.",
  required,
}: {
  label: string;
  value: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel required={required}>{label}</FieldLabel>
      <Textarea
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

const DETAIL_PLACEHOLDER = "Napiš všechno: název, dávkování, jak dlouho.";

// Four mutually exclusive options — "hlavní cíl" is meant to be the one
// thing driving the plan, so "zlepšit výkon" (which can ride along with any
// of these, not compete with them) moved down into "Co dalšího chceš
// zlepšit?" below instead of sitting here as a fifth option that overlapped
// with the rest. The admin-side anamnesis form still offers "výkon" as a
// settable primary goal of its own (src/app/admin/clients/[id]/anamneza/
// page.tsx) — if a provider sets that by hand, this radio group will render
// unselected until the client picks one of the four below, same trade-off
// as the value simply not existing in this list at all.
const PRIMARY_GOAL_OPTIONS = [
  { label: "Hubnutí", value: "hubnutí" },
  { label: "Udržení hmotnosti", value: "udržení váhy" },
  // The label used to say "svalovou hmotu" (muscle specifically), which
  // doesn't match what "nárůst hmotnosti" actually stores or what the
  // admin-side form calls the same value ("Nárůst hmotnosti", plain) — left
  // no way to say "I just want to gain weight" without implying it has to
  // be lean mass. Kept general on purpose; muscle vs. fat split is a
  // consultation conversation, not an intake checkbox.
  { label: "Nárůst hmotnosti", value: "nárůst hmotnosti" },
  { label: "Rekompozice (snížení tuku, nárůst svalové hmoty)", value: "rekompozice" },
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

// The intake questionnaire on its own page (/client/anamneza), one step at
// a time: it used to live in a side sheet, which was cramped for this many
// steps. When it's sent, the client goes to `doneHref`.
export function IntakeWizard({
  existing,
  doneHref,
}: {
  existing: MyAnamnesis | null;
  doneHref: string;
}) {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(() => computeResumeStep(existing));
  const [answers, setAnswers] = useState<IntakeAnswers>(() => fromExisting(existing));
  const [isPending, startTransition] = useTransition();
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Ano/Ne gates that don't map to their own stored column — the
  // substantive answer lives in the field they reveal (e.g. `medications`),
  // same as the admin-side anamnesis form, which has no separate flags.
  // Tri-state (true/false/null) on purpose: a brand-new client has answered
  // neither, so the radio must render unselected rather than defaulting to
  // "Ne" — that used to look pre-filled even though nobody had picked
  // anything. Resuming with existing data that already shows "Ano" (a
  // non-empty healthIssues/medications/... value) still starts there; there
  // is no column to tell "answered Ne" apart from "never answered" when
  // resuming, so that case starts unanswered again too (minor re-click, but
  // never a silent wrong default).
  const [hasHealthIssues, setHasHealthIssues] = useState<boolean | null>(
    (existing?.healthIssues.length ?? 0) > 0 ? true : null
  );
  const [takesMedication, setTakesMedication] = useState<boolean | null>(
    existing?.medications ? true : null
  );
  const [takesSupplements, setTakesSupplements] = useState<boolean | null>(
    existing?.supplements ? true : null
  );
  const [hasFoodAllergies, setHasFoodAllergies] = useState<boolean | null>(
    existing?.allergies ? true : null
  );
  const [hasIntolerances, setHasIntolerances] = useState<boolean | null>(
    existing?.intolerances ? true : null
  );
  // Optional (not gated in isStepValid below) — so this one stays
  // unanswered-by-default too, but nothing requires picking either side.
  const [drinksCoffee, setDrinksCoffee] = useState<boolean | null>(
    existing?.coffeeType ? true : null
  );
  const [diabetesType, setDiabetesType] = useState<string | null>(null);

  function set<K extends keyof IntakeAnswers>(key: K, value: IntakeAnswers[K]) {
    setAnswers((a) => ({ ...a, [key]: value }));
  }

  // Required-ness is computed here, not baked into native <input required>
  // — there's no per-step <form> to submit, each step just toggles `step`
  // directly (see goNext below), so this is what actually gates
  // "Další"/"Odeslat". Keyed to exactly what's marked with a * below; a
  // field left optional there never got a case here either. The Ano/Ne
  // gates (hasHealthIssues, takesMedication, ...) are tri-state now, so
  // they're checked here too — `=== null` means genuinely unanswered, not
  // just "Ne".
  function isStepValid(s: number): boolean {
    switch (s) {
      case 0:
        return (
          !!answers.sex &&
          !!answers.birthDate &&
          answers.heightCm != null &&
          answers.currentWeightKg != null
        );
      case 1: {
        if (!answers.primaryGoal) return false;
        const needsTarget =
          answers.primaryGoal === "hubnutí" || answers.primaryGoal === "nárůst hmotnosti";
        return !needsTarget || answers.targetWeightKg != null;
      }
      case 2: {
        if (hasHealthIssues === null) return false;
        if (hasHealthIssues && answers.healthIssues.length === 0) return false;
        if (answers.healthIssues.includes("Cukrovka / diabetes") && !diabetesType) return false;
        if (answers.healthIssues.includes("Něco jiného") && !answers.healthIssuesOther) {
          return false;
        }
        if (takesMedication === null) return false;
        if (takesMedication && !answers.medications) return false;
        if (takesSupplements === null) return false;
        if (takesSupplements && !answers.supplements) return false;
        if (!answers.familyHistoryExists) return false;
        if (
          answers.familyHistoryExists === "ano" &&
          answers.familyHistoryTypes.length === 0
        ) {
          return false;
        }
        return true;
      }
      case 3: {
        if (hasFoodAllergies === null) return false;
        if (hasFoodAllergies && !answers.allergies) return false;
        if (hasIntolerances === null) return false;
        if (hasIntolerances && !answers.intolerances) return false;
        if (!answers.dietDirection) return false;
        if (answers.dietDirection === "Jiný" && !answers.dietDirectionOther) return false;
        return true;
      }
      case 4:
        return !!answers.workType && !!answers.sleepTime && !!answers.wakeTime;
      case 5: {
        if (!answers.exerciseFrequency) return false;
        if (answers.exerciseFrequency !== "Ne") {
          if (!answers.sports) return false;
          if (answers.trainingFrequencyPerWeek == null) return false;
        }
        return true;
      }
      case 6: {
        if (!answers.mealRegularity) return false;
        if (answers.mealTypesPerDay.length === 0) return false;
        if (answers.whereEats.length === 0) return false;
        if (answers.whereEats.includes("V restauracích") && !answers.eatingOutFrequency) {
          return false;
        }
        return true;
      }
      case 7:
        return answers.desiredMealTypes.length > 0;
      case 8:
        return answers.fluidIntakeLiters != null;
      default:
        return true;
    }
  }

  const isLast = step === STEP_TITLES.length - 1;

  function goNext() {
    // Fire-and-forget — a finished step is the natural checkpoint, and
    // waiting on the network before advancing would make every "Další"
    // click feel laggy for no benefit the client can see.
    void saveMyAnamnesisDraft(answers);
    setStep((s) => Math.min(s + 1, STEP_TITLES.length - 1));
    scrollRef.current?.scrollIntoView({ block: "start" });
  }
  // Back to a step already done (the Stepper's dots).
  function goTo(index: number) {
    if (index >= step) return;
    setStep(index);
    scrollRef.current?.scrollIntoView({ block: "start" });
  }
  function goBack() {
    setStep((s) => Math.max(s - 1, 0));
    scrollRef.current?.scrollIntoView({ block: "start" });
  }

  // Catches progress on whatever step the client was mid-typing when they
  // left the page — goNext above only checkpoints a step once they
  // actually move past it. Kept in a ref, synced every render by its own
  // effect, so the unmount effect below never needs to re-run (and
  // re-attach a new cleanup) on every keystroke — it only reads the ref's
  // latest value once, right when the component actually unmounts.
  const answersRef = useRef(answers);
  useEffect(() => {
    answersRef.current = answers;
  });
  useEffect(() => {
    return () => {
      void saveMyAnamnesisDraft(answersRef.current);
    };
  }, []);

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
      router.push(doneHref);
      router.refresh();
    });
  }

  return (
    // scroll-mt clears the sticky client header when a step change scrolls
    // back to the top of the questionnaire.
    // flex-1 so Zpět / Další sit at the bottom of the page even on a short
    // step; scroll-mt clears the sticky client header when a step change
    // scrolls back to the top.
    <div ref={scrollRef} className="flex flex-1 scroll-mt-24 flex-col gap-8">
      {/* From sm the steps as dots across the top (done ones can be
          clicked to go back); on a phone, where ten dots don't fit, a
          progress bar under the title. */}
      <Stepper
        steps={STEP_TITLES.map((label, i) => ({ label, icon: STEP_ICONS[i] }))}
        current={step}
        onStepClick={goTo}
        className="hidden sm:block"
      />
      <div className="flex flex-col gap-3">
        <Eyebrow>Vstupní anamnéza</Eyebrow>
        <h1 className="text-h1">
          {STEP_TITLES[step]}
        </h1>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted sm:hidden">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${((step + 1) / STEP_TITLES.length) * 100}%` }}
          />
        </div>
      </div>

      <div>
        <div className="flex flex-col gap-6">
          {step === 0 && (
            <>
              <div className="grid gap-6 sm:grid-cols-2">
                <SelectField
                  label="Pohlaví"
                  value={answers.sex}
                  onChange={(v) => set("sex", v)}
                  options={["Žena", "Muž", "Jiné"]}
                  placeholder="Vyber"
                  required
                />
                <div className="flex flex-col gap-1.5">
                  <FieldLabel required>
                    <label htmlFor="intake-birth-date">Datum narození</label>
                  </FieldLabel>
                  <DatePickerField
                    id="intake-birth-date"
                    name="birthDate"
                    defaultValue={answers.birthDate ?? undefined}
                    onValueChange={(v) => set("birthDate", v)}
                    years={[BIRTH_YEAR_FROM, BIRTH_YEAR_TO]}
                  />
                </div>
              </div>
              <div className="grid gap-6 sm:grid-cols-2">
                <TextField
                  label="Výška"
                  type="number"
                  value={answers.heightCm}
                  onChange={(v) => set("heightCm", v === "" ? null : Number(v))}
                  placeholder="Např. 170 cm"
                  required
                />
                <TextField
                  label="Hmotnost"
                  type="number"
                  value={answers.currentWeightKg}
                  onChange={(v) => set("currentWeightKg", v === "" ? null : Number(v))}
                  placeholder="Např. 70 kg"
                  required
                />
              </div>
              <div className="grid gap-6 sm:grid-cols-2">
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
              </div>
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
                required
              />
              {/* Only for the two goals a single target-weight number
                  actually answers — udržení váhy/rekompozice/výkon have no
                  one weight axis to aim at (same reasoning as
                  formatGoalProgress, lib/goal.ts), so the field doesn't
                  show at all there rather than sitting around unrequired. */}
              {(answers.primaryGoal === "hubnutí" ||
                answers.primaryGoal === "nárůst hmotnosti") && (
                <div className="rounded-box bg-muted/50 p-4">
                  <TextField
                    label="Jaká je tvoje cílová hmotnost?"
                    type="number"
                    value={answers.targetWeightKg}
                    onChange={(v) => set("targetWeightKg", v === "" ? null : Number(v))}
                    placeholder="Např. 65 kg"
                    required
                  />
                </div>
              )}
              <CheckboxGroupField
                label="Co dalšího chceš zlepšit?"
                value={answers.secondaryGoals}
                onChange={(v) => set("secondaryGoals", v)}
                options={[
                  "Zlepšit sportovní výkon",
                  "Snížit potřebu léků",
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
                value={hasHealthIssues === null ? null : hasHealthIssues ? "Ano" : "Ne"}
                onChange={(v) => setHasHealthIssues(v === "Ano")}
                options={["Ano", "Ne"]}
                required
              />
              {hasHealthIssues && (
                <div className="flex flex-col gap-3 rounded-box bg-muted/50 p-4">
                  <CheckboxGroupField
                    label="Vyber konkrétní problémy"
                    value={answers.healthIssues}
                    onChange={(v) => set("healthIssues", v)}
                    options={HEALTH_ISSUE_OPTIONS}
                    required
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
                      required
                    />
                  )}
                </div>
              )}

              <RadioField
                label="Bereš nějaké léky?"
                value={takesMedication === null ? null : takesMedication ? "Ano" : "Ne"}
                onChange={(v) => setTakesMedication(v === "Ano")}
                options={["Ano", "Ne"]}
                required
              />
              {takesMedication && (
                <div className="rounded-box bg-muted/50 p-4">
                  <TextAreaField
                    label="Jaké?"
                    value={answers.medications}
                    onChange={(v) => set("medications", v)}
                    placeholder={DETAIL_PLACEHOLDER}
                    required
                  />
                </div>
              )}

              <RadioField
                label="Bereš nějaké doplňky stravy?"
                value={takesSupplements === null ? null : takesSupplements ? "Ano" : "Ne"}
                onChange={(v) => setTakesSupplements(v === "Ano")}
                options={["Ano", "Ne"]}
                required
              />
              {takesSupplements && (
                <div className="rounded-box bg-muted/50 p-4">
                  <TextAreaField
                    label="Jaké?"
                    value={answers.supplements}
                    onChange={(v) => set("supplements", v)}
                    placeholder={DETAIL_PLACEHOLDER}
                    required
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
                required
              />
              {answers.familyHistoryExists === "ano" && (
                <div className="flex flex-col gap-3 rounded-box bg-muted/50 p-4">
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
                    required
                  />
                  <TextAreaField
                    label="U koho?"
                    value={answers.familyHistoryDetail}
                    onChange={(v) => set("familyHistoryDetail", v)}
                    placeholder="Např. otec cukrovka 2. typu od 50 let, atd."
                  />
                </div>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <RadioField
                label="Máš nějaké potravinové alergie?"
                value={hasFoodAllergies === null ? null : hasFoodAllergies ? "Ano" : "Ne"}
                onChange={(v) => setHasFoodAllergies(v === "Ano")}
                options={["Ano", "Ne"]}
                required
              />
              {hasFoodAllergies && (
                <div className="rounded-box bg-muted/50 p-4">
                  <TextAreaField
                    label="Jaké?"
                    value={answers.allergies}
                    onChange={(v) => set("allergies", v)}
                    placeholder="Např. ořechy, lepek, mléčné výrobky…"
                    required
                  />
                </div>
              )}

              <RadioField
                label="Máš nějaké intolerance?"
                value={hasIntolerances === null ? null : hasIntolerances ? "Ano" : "Ne"}
                onChange={(v) => setHasIntolerances(v === "Ano")}
                options={["Ano", "Ne"]}
                required
              />
              {hasIntolerances && (
                <div className="rounded-box bg-muted/50 p-4">
                  <TextAreaField
                    label="Jaké?"
                    value={answers.intolerances}
                    onChange={(v) => set("intolerances", v)}
                    placeholder="Např. laktóza, histamin, lepek…"
                    required
                  />
                </div>
              )}

              <RadioField
                label="Držíš nějaký výživový směr?"
                value={answers.dietDirection}
                onChange={(v) => set("dietDirection", v)}
                options={["Ne", "Vegetariánství", "Veganství", "Low-carb/keto", "Jiný"]}
                required
              />
              {answers.dietDirection === "Jiný" && (
                <div className="rounded-box bg-muted/50 p-4">
                  <TextAreaField
                    label="Jaký?"
                    value={answers.dietDirectionOther}
                    onChange={(v) => set("dietDirectionOther", v)}
                    placeholder="Např. paleo, IF, FODMAP…"
                    required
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
                <div className="rounded-box bg-muted/50 p-4">
                  <TextAreaField
                    label="A jaké byly zkušenosti?"
                    value={answers.pastDietsExperience}
                    onChange={(v) => set("pastDietsExperience", v)}
                    placeholder="Co fungovalo, co ne, jak dlouho to vydrželo…"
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
                required
              />
              <RadioField
                label="Pracuješ na směny?"
                value={answers.shiftWork}
                onChange={(v) => set("shiftWork", v)}
                options={[
                  "Ne, mám pravidelnou pracovní dobu",
                  "Ano – denní/noční",
                  "Ano – třísměnný provoz",
                ]}
              />
              <div className="flex gap-4">
                <div className="flex-1">
                  <TextField
                    label="Kdy chodíš spát?"
                    type="time"
                    value={answers.sleepTime}
                    onChange={(v) => set("sleepTime", v)}
                    required
                  />
                </div>
                <div className="flex-1">
                  <TextField
                    label="Kdy vstáváš?"
                    type="time"
                    value={answers.wakeTime}
                    onChange={(v) => set("wakeTime", v)}
                    required
                  />
                </div>
              </div>
              <RadioField
                label="Jak spíš?"
                value={answers.sleepQuality}
                onChange={(v) => set("sleepQuality", v)}
                options={["Výborně", "Dobře", "Špatně"]}
              />
              {(answers.sleepQuality === "Dobře" || answers.sleepQuality === "Špatně") && (
                <div className="rounded-box bg-muted/50 p-4">
                  <TextAreaField
                    label="Co ti to komplikuje? Špatně usínáš, probouzíš se v noci, nemůžeš dospat?"
                    value={answers.sleepIssues}
                    onChange={(v) => set("sleepIssues", v)}
                    placeholder="Popiš vlastními slovy…"
                  />
                </div>
              )}
            </>
          )}

          {step === 5 && (
            <>
              <RadioField
                label="Jak často sportuješ?"
                value={answers.exerciseFrequency}
                onChange={(v) => set("exerciseFrequency", v)}
                options={["Ne", "Občas", "Pravidelně"]}
                required
              />
              {answers.exerciseFrequency && answers.exerciseFrequency !== "Ne" && (
                <div className="flex flex-col gap-3 rounded-box bg-muted/50 p-4">
                  <TextAreaField
                    label="Jaké aktivity děláš?"
                    value={answers.sports}
                    onChange={(v) => set("sports", v)}
                    placeholder="Např. běhání, posilovna, tenis…"
                    required
                  />
                  <RadioField
                    label="Kolikrát týdně sportuješ?"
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
                    required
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
                required
              />
              <CheckboxGroupField
                label="Která jídla během dne jíš?"
                value={answers.mealTypesPerDay}
                onChange={(v) => set("mealTypesPerDay", v)}
                options={MEAL_ORDER}
                required
              />
              {/* Multiselect, not a single "Kombinuji" option — kde si
                  člověk vaří, jí v kantýně a chodí do restaurace jsou tři
                  nezávislé věci, co se běžně prolínají, ne čtvrtá volba. */}
              <CheckboxGroupField
                label="Kde se stravuješ?"
                value={answers.whereEats}
                onChange={(v) => set("whereEats", v)}
                options={["Hlavně si vařím doma", "V práci v jídelně/kantýně", "V restauracích"]}
                required
              />
              {answers.whereEats.includes("V restauracích") && (
                <div className="rounded-box bg-muted/50 p-4">
                  <RadioField
                    label="Jak často jíš venku?"
                    value={answers.eatingOutFrequency}
                    onChange={(v) => set("eatingOutFrequency", v)}
                    options={["Výjimečně", "1–2x týdně", "3–4x týdně", "Skoro denně"]}
                    required
                  />
                </div>
              )}
            </>
          )}

          {step === 7 && (
            <>
              <div className="grid gap-6 sm:grid-cols-2">
                <TextAreaField label="Snídaně" value={answers.breakfastDescription} onChange={(v) => set("breakfastDescription", v)} placeholder="Co si obvykle dáváš k snídani?" />
                <TextAreaField label="Dopolední svačina" value={answers.morningSnackDescription} onChange={(v) => set("morningSnackDescription", v)} placeholder="Svačíš dopoledne? Co si na ni obvykle dáváš?" />
              </div>
              <div className="grid gap-6 sm:grid-cols-2">
                <TextAreaField label="Oběd" value={answers.lunchDescription} onChange={(v) => set("lunchDescription", v)} placeholder="Co obvykle jíš k obědu?" />
                <TextAreaField label="Odpolední svačina" value={answers.afternoonSnackDescription} onChange={(v) => set("afternoonSnackDescription", v)} placeholder="Svačíš odpoledne? Co si na ni obvykle dáváš?" />
              </div>
              <div className="grid gap-6 sm:grid-cols-2">
                <TextAreaField label="Večeře" value={answers.dinnerDescription} onChange={(v) => set("dinnerDescription", v)} placeholder="Co obvykle jíš k večeři?" />
                <TextAreaField label="Druhá večeře" value={answers.secondDinnerDescription} onChange={(v) => set("secondDinnerDescription", v)} placeholder="Dáváš si i druhou večeři? Co si na ni obvykle dáváš?" />
              </div>
              <CheckboxGroupField
                label="Která jídla bys chtěl/a mít zařazené v jídelníčku?"
                value={answers.desiredMealTypes}
                onChange={(v) => set("desiredMealTypes", v)}
                options={MEAL_ORDER}
                required
              />
              <TextAreaField
                label="Jaké potraviny nechceš mít zařazené v jídelníčku?"
                value={answers.unwantedFoods}
                onChange={(v) => set("unwantedFoods", v)}
                placeholder="Např. játra, mořské plody, houby… Ptám se čistě na chuťové preference, alergie a intolerance sem nepočítám."
              />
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
                required
              />
              <RadioField
                label="Piješ kávu?"
                value={drinksCoffee === null ? null : drinksCoffee ? "Ano" : "Ne"}
                onChange={(v) => setDrinksCoffee(v === "Ano")}
                options={["Ano", "Ne"]}
              />
              {drinksCoffee && (
                <div className="flex flex-col gap-3 rounded-box bg-muted/50 p-4">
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
                label="Co dalšího bych měl vědět?"
                value={answers.additionalNotes}
                onChange={(v) => set("additionalNotes", v)}
                placeholder="Cokoliv…"
              />
              <CheckboxGroupField
                label="Odkud ses o mně dozvěděl/a?"
                value={answers.foundVia}
                onChange={(v) => set("foundVia", v)}
                options={["Instagram", "Facebook", "Web", "Od kamarádů/známých", "Reklama", "Jinde"]}
              />
            </>
          )}

          {submitError && (
            <Alert>
              {submitError}
            </Alert>
          )}
        </div>
      </div>

      <div className="mt-auto flex justify-between gap-3">
        <Button type="button" size="xl" variant="outline" className="max-sm:flex-1" onClick={goBack} disabled={step === 0}>
          Zpět
        </Button>
        {isLast ? (
          <Button
            type="button"
            size="xl"
            className="max-sm:flex-1"
            onClick={handleSubmit}
            disabled={!isStepValid(step)} loading={isPending} loadingText="Odesílám…"
          >
            Odeslat
          </Button>
        ) : (
          <Button type="button" size="xl" className="max-sm:flex-1" onClick={goNext} disabled={!isStepValid(step)}>
            Další
          </Button>
        )}
      </div>
    </div>
  );
}
