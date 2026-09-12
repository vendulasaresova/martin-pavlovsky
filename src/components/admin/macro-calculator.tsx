"use client";

import { useEffect, useState } from "react";
import { Pencil, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// PAL (activity level), 1.2–2.2 — same four sedentary/light/moderate/heavy
// categories the intake wizard's "Typ práce" question already offers
// (verified in src/components/client/intake-wizard.tsx), plus two more
// reaching up to the top of that range for genuinely high-output clients.
const PAL_OPTIONS = [
  { value: "Sedavá (kancelář)", multiplier: 1.2 },
  { value: "Lehká aktivita", multiplier: 1.375 },
  { value: "Středně náročná", multiplier: 1.55 },
  { value: "Vysoká aktivita", multiplier: 1.725 },
  { value: "Velmi vysoká aktivita", multiplier: 1.9 },
  { value: "Extrémní aktivita / vrcholový sport", multiplier: 2.2 },
];
const PAL_MULTIPLIER: Record<string, number> = Object.fromEntries(
  PAL_OPTIONS.map((o) => [o.value, o.multiplier])
);

const SEX_OPTIONS = [
  { value: "žena", label: "Žena" },
  { value: "muž", label: "Muž" },
  { value: "jiné", label: "Jiné" },
];

// Revised (Roza & Shizgal 1984) Harris-Benedict — "jiné" has no published
// sex-specific term to plug in, so it falls back to the male/female
// average, same spirit as the old Mifflin-St Jeor's SEX_OFFSET fallback.
function harrisBenedict(weightKg: number, heightCm: number, age: number, sex: string) {
  const male = 88.362 + 13.397 * weightKg + 4.799 * heightCm - 5.677 * age;
  const female = 447.593 + 9.247 * weightKg + 3.098 * heightCm - 4.33 * age;
  if (sex === "muž") return male;
  if (sex === "žena") return female;
  return (male + female) / 2;
}

// Katch-McArdle — needs FFM (fat-free mass) instead of sex/age, so it reads
// on body composition directly rather than population averages. The two
// formulas' average is the calculator's starting point for "BMR", not
// either one alone.
function katchMcArdle(ffmKg: number) {
  return 370 + 21.6 * ffmKg;
}

export type MacroCalculatorPrefill = {
  weightKg: number | null;
  heightCm: number | null;
  age: number | null;
  sex: string | null;
  ffmKg: number | null;
  // Only meaningful for CepCalculatorFields, and only when reopening an
  // existing plan for editing — a fresh plan has no previous PAL/deficit to
  // carry over, so the create-flow dialog just leaves these undefined.
  pal?: string | null;
  deficitSurplus?: number | null;
};

export type MacroResult = {
  kcal: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  pal: string | null;
  deficitSurplus: number;
};

function NumberField({
  label,
  value,
  onChange,
  step,
  placeholder,
  disabled,
  className,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  step?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1 ${className ?? ""}`}>
      {label && <Label className="text-xs text-muted-foreground">{label}</Label>}
      <Input
        type="number"
        inputMode="decimal"
        step={step ?? "1"}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function ResultBlock({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg bg-card px-3 py-2 ring-1 ring-border">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-foreground">
        {value !== null ? `${Math.round(value)} kcal` : "—"}
      </span>
    </div>
  );
}

export function formatNum(value: number, decimals: number) {
  if (!Number.isFinite(value)) return "";
  return value.toFixed(decimals).replace(/\.0+$/, "").replace(/(\.\d*[1-9])0+$/, "$1");
}

// One macro's row in a 4-column % CEP / g / g/kg / g/kg FFM table — grams
// is the one number actually persisted (nutrition_plans.protein_g/carb_g/
// fat_g), the other three columns are just different unit views of it.
// Editing *any* of the four solves back to grams and every other column
// re-derives from that, so they always stay mutually consistent instead of
// one being "the real one". Exported so the plan editor's own "upravit
// denní cíle" drawer (an existing plan, not a fresh calculation) can reuse
// the exact same table instead of a second implementation of this math.
export function MacroRow({
  label,
  kcalPerG,
  grams,
  onGramsChange,
  cep,
  weightKg,
  ffmKg,
}: {
  label: string;
  kcalPerG: number;
  grams: number;
  onGramsChange: (grams: number) => void;
  cep: number;
  weightKg: number;
  ffmKg: number;
}) {
  const percent = cep > 0 ? (grams * kcalPerG * 100) / cep : 0;
  const perKg = weightKg > 0 ? grams / weightKg : 0;
  const perFfm = ffmKg > 0 ? grams / ffmKg : 0;

  return (
    <>
      <span className="self-center text-sm font-medium text-foreground">{label}</span>
      <NumberField
        value={formatNum(percent, 0)}
        onChange={(v) => cep > 0 && onGramsChange(((Number(v) || 0) / 100) * (cep / kcalPerG))}
        step="1"
      />
      <NumberField value={formatNum(grams, 0)} onChange={(v) => onGramsChange(Number(v) || 0)} step="1" />
      <NumberField
        value={formatNum(perKg, 1)}
        onChange={(v) => weightKg > 0 && onGramsChange((Number(v) || 0) * weightKg)}
        step="0.1"
        disabled={weightKg <= 0}
      />
      <NumberField
        value={formatNum(perFfm, 1)}
        onChange={(v) => ffmKg > 0 && onGramsChange((Number(v) || 0) * ffmKg)}
        step="0.1"
        disabled={ffmKg <= 0}
      />
    </>
  );
}

export type CepResult = {
  cep: number;
  weightKg: number;
  ffmKg: number;
  pal: string | null;
  deficitSurplus: number;
};

// The energy side of the plan, worked as a visible sequence of steps (not
// one opaque formula): Harris-Benedict and Katch-McArdle each give a BMR
// estimate → their average (editable — a trainer's own judgment can
// override it) → × PAL → the trainer's own kcal deficit/surplus on top →
// CEP (celkový energetický příjem). This is the full table, with no
// expand/collapse or "step 2" concept of its own — a caller mounts it only
// while its own CEP section is expanded, and decides what "confirm" means
// (the create-flow calculator unlocks a fresh macro split; the edit drawer
// just overwrites the plan's existing dailyKcal). Exported so both places
// render literally the same table instead of two implementations of this
// math ever drifting apart.
export function CepCalculatorFields({
  prefill,
  onApply,
  confirmLabel = "Použít do plánu",
}: {
  prefill: MacroCalculatorPrefill;
  onApply: (result: CepResult) => void;
  confirmLabel?: string;
}) {
  const [weightKg, setWeightKg] = useState(prefill.weightKg?.toString() ?? "");
  const [heightCm, setHeightCm] = useState(prefill.heightCm?.toString() ?? "");
  const [age, setAge] = useState(prefill.age?.toString() ?? "");
  const [sex, setSex] = useState<string | null>(prefill.sex);
  const [ffmKg, setFfmKg] = useState(prefill.ffmKg?.toString() ?? "");

  // Undefined = "not overridden, keep tracking the live computed value";
  // becomes a fixed number the moment the trainer types into that field.
  const [avgBmrOverride, setAvgBmrOverride] = useState<string | undefined>(undefined);
  // null (not "") from the first render on, same as FormSelect elsewhere —
  // Base UI's Select treats `undefined` as "stay uncontrolled" and anything
  // else (including null) as controlled; flipping between the two after
  // mount is what it warns about.
  const [pal, setPal] = useState<string | null>(prefill.pal ?? null);
  const [deficitSurplus, setDeficitSurplus] = useState(
    prefill.deficitSurplus ? String(prefill.deficitSurplus) : "0"
  );

  const w = Number(weightKg);
  const h = Number(heightCm);
  const a = Number(age);
  const ffm = Number(ffmKg);

  const hbBmr = w > 0 && h > 0 && a > 0 && sex ? harrisBenedict(w, h, a, sex) : null;
  const kmBmr = ffm > 0 ? katchMcArdle(ffm) : null;
  const computedAvgBmr = hbBmr !== null && kmBmr !== null ? (hbBmr + kmBmr) / 2 : (hbBmr ?? kmBmr);
  const avgBmr =
    avgBmrOverride !== undefined && avgBmrOverride !== "" ? Number(avgBmrOverride) : computedAvgBmr;

  const palMultiplier = pal ? PAL_MULTIPLIER[pal] : undefined;
  const tdee = avgBmr !== null && palMultiplier ? avgBmr * palMultiplier : null;
  const cep = tdee !== null ? tdee + (Number(deficitSurplus) || 0) : null;

  const canConfirm = cep !== null && cep > 0;

  return (
    <>
      <p className="text-xs font-medium text-muted-foreground">
        Výpočet celkového energetického příjmu (CEP)
      </p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <NumberField label="Hmotnost (kg)" value={weightKg} onChange={setWeightKg} step="0.1" />
        <NumberField label="Výška (cm)" value={heightCm} onChange={setHeightCm} />
        <NumberField label="Věk" value={age} onChange={setAge} />
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Pohlaví</Label>
          <Select value={sex} onValueChange={(v) => setSex(v ?? null)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Vyberte" />
            </SelectTrigger>
            <SelectContent>
              {SEX_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <NumberField label="FFM (kg)" value={ffmKg} onChange={setFfmKg} step="0.1" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <ResultBlock label="Harris-Benedict" value={hbBmr} />
        <ResultBlock label="Katch-McArdle" value={kmBmr} />
      </div>

      <NumberField
        label="Průměr BMR (lze ručně upravit)"
        value={avgBmrOverride ?? (computedAvgBmr !== null ? String(Math.round(computedAvgBmr)) : "")}
        onChange={setAvgBmrOverride}
      />

      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">PAL (aktivita)</Label>
          <Select value={pal} onValueChange={(v) => setPal(v ?? null)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Vyberte" />
            </SelectTrigger>
            <SelectContent>
              {PAL_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.value} ({option.multiplier})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <NumberField
          label="Deficit (−) / nadbytek (+), kcal"
          value={deficitSurplus}
          onChange={setDeficitSurplus}
        />
      </div>

      <div className="flex flex-col gap-0.5 rounded-lg bg-card px-3 py-2 text-center ring-1 ring-border">
        <span className="text-xs text-muted-foreground">CEP</span>
        <span className="text-xl font-semibold text-foreground">
          {cep !== null ? `${Math.round(cep)} kcal` : "—"}
        </span>
      </div>

      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={!canConfirm}
        onClick={() =>
          canConfirm &&
          onApply({
            cep: Math.round(cep!),
            weightKg: w,
            ffmKg: ffm,
            pal,
            deficitSurplus: Number(deficitSurplus) || 0,
          })
        }
      >
        {confirmLabel}
      </Button>
    </>
  );
}

// Confirming step 1 (the "Použít do plánu" button inside CepCalculatorFields
// above) collapses it to one summary row (still reopenable via the pencil)
// and unlocks step 2: the same CEP split into protein/carb/fat, each
// editable as % of CEP, grams, g/kg body weight, or g/kg FFM at once — see
// MacroRow.
export function MacroCalculatorFields({
  prefill,
  onCalculate,
}: {
  prefill: MacroCalculatorPrefill;
  onCalculate: (result: MacroResult) => void;
}) {
  const [step1Expanded, setStep1Expanded] = useState(true);
  const [step2Unlocked, setStep2Unlocked] = useState(false);
  const [cep, setCep] = useState<number | null>(null);
  const [weightKg, setWeightKg] = useState(prefill.weightKg ?? 0);
  const [ffmKg, setFfmKg] = useState(prefill.ffmKg ?? 0);
  const [pal, setPal] = useState<string | null>(null);
  const [deficitSurplus, setDeficitSurplus] = useState(0);
  const [proteinG, setProteinG] = useState(0);
  const [fatG, setFatG] = useState(0);
  const [carbG, setCarbG] = useState(0);

  // Each MacroRow recomputes its own % independently (see there) — this is
  // just their sum, to flag when the three rows' grams don't actually add
  // back up to the CEP they're supposed to split (over- or under-100%),
  // since nothing here enforces that automatically.
  const totalMacroPercent =
    cep !== null && cep > 0 ? ((proteinG * 4 + carbG * 4 + fatG * 9) * 100) / cep : 100;

  // Keeps the surrounding form's actual (hidden, submitted) dailyKcal/
  // protein/carb/fatG fields live-synced once step 2 is in play — every
  // further tweak in either step propagates up without a second "confirm"
  // click, the same "controlled, freely overridable" contract the parent
  // dialog already documents for those fields.
  useEffect(() => {
    if (!step2Unlocked || cep === null) return;
    onCalculate({
      kcal: Math.round(cep),
      proteinG: Math.round(proteinG),
      carbG: Math.round(carbG),
      fatG: Math.round(fatG),
      pal,
      deficitSurplus,
    });
    // onCalculate identity isn't stable across parent renders and isn't
    // part of what should retrigger this sync.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step2Unlocked, cep, proteinG, carbG, fatG, pal, deficitSurplus]);

  function handleApplyCep(result: CepResult) {
    setCep(result.cep);
    setWeightKg(result.weightKg);
    setFfmKg(result.ffmKg);
    setPal(result.pal);
    setDeficitSurplus(result.deficitSurplus);
    if (!step2Unlocked) {
      const defaultProteinG = 2 * result.weightKg;
      const defaultFatG = (result.cep * 0.25) / 9;
      const defaultCarbG = Math.max(0, (result.cep - defaultProteinG * 4 - defaultFatG * 9) / 4);
      setProteinG(defaultProteinG);
      setFatG(defaultFatG);
      setCarbG(defaultCarbG);
      setStep2Unlocked(true);
    }
    setStep1Expanded(false);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 rounded-xl bg-muted/50 p-3">
        {step1Expanded ? (
          <CepCalculatorFields prefill={prefill} onApply={handleApplyCep} />
        ) : (
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-muted-foreground">
              CEP <span className="font-semibold text-foreground">{Math.round(cep ?? 0)} kcal</span>
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Upravit výpočet CEP"
              onClick={() => setStep1Expanded(true)}
            >
              <Pencil />
            </Button>
          </div>
        )}
      </div>

      {step2Unlocked && cep !== null && (
        <div className="flex flex-col gap-2 rounded-xl bg-muted/50 p-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            Rozpis makroživin
            {Math.abs(totalMacroPercent - 100) > 0.5 && (
              <span
                className="flex items-center gap-1 text-destructive"
                title={`Součet ${formatNum(totalMacroPercent, 0)} % CEP — mělo by být 100 %`}
              >
                <TriangleAlert className="size-3.5" />
                {formatNum(totalMacroPercent, 0)} % CEP
              </span>
            )}
          </p>
          <div className="grid grid-cols-[auto_repeat(4,1fr)] items-center gap-x-2 gap-y-2">
            <span />
            <span className="text-center text-xs text-muted-foreground">% CEP</span>
            <span className="text-center text-xs text-muted-foreground">g</span>
            <span className="text-center text-xs text-muted-foreground">g/kg hmotnosti</span>
            <span className="text-center text-xs text-muted-foreground">g/kg FFM</span>

            <MacroRow
              label="Bílkoviny"
              kcalPerG={4}
              grams={proteinG}
              onGramsChange={setProteinG}
              cep={cep}
              weightKg={weightKg}
              ffmKg={ffmKg}
            />
            <MacroRow
              label="Sacharidy"
              kcalPerG={4}
              grams={carbG}
              onGramsChange={setCarbG}
              cep={cep}
              weightKg={weightKg}
              ffmKg={ffmKg}
            />
            <MacroRow
              label="Tuky"
              kcalPerG={9}
              grams={fatG}
              onGramsChange={setFatG}
              cep={cep}
              weightKg={weightKg}
              ffmKg={ffmKg}
            />
          </div>
        </div>
      )}
    </div>
  );
}
