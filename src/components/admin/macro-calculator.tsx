"use client";

import { useState } from "react";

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

// PAL (activity) multiplier keyed by `client_anamnesis.work_type` — the
// intake wizard's "Typ práce" question already offers exactly the four
// standard sedentary/light/moderate/heavy categories (verified in
// src/components/client/intake-wizard.tsx), so it doubles as the activity
// input here instead of introducing a separate question.
const ACTIVITY_OPTIONS = [
  { value: "Sedavá (kancelář)", multiplier: 1.2 },
  { value: "Lehká aktivita", multiplier: 1.375 },
  { value: "Středně náročná", multiplier: 1.55 },
  { value: "Fyzicky náročná", multiplier: 1.725 },
];
const ACTIVITY_MULTIPLIER: Record<string, number> = Object.fromEntries(
  ACTIVITY_OPTIONS.map((o) => [o.value, o.multiplier])
);

const SEX_OPTIONS = ["Žena", "Muž", "Jiné"];
// Mifflin-St Jeor's male/female additive constant — "Jiné" falls back to the
// midpoint as a documented approximation, admin can still override the result.
const SEX_OFFSET: Record<string, number> = { Muž: 5, Žena: -161, Jiné: -78 };

const GOAL_PERCENT: Record<string, number> = {
  hubnutí: -15,
  "udržení váhy": 0,
  "nárůst hmotnosti": 12,
};

export type MacroCalculatorPrefill = {
  weightKg: number | null;
  heightCm: number | null;
  age: number | null;
  sex: string | null;
  activityLevel: string | null;
  goal: string | null;
};

export type MacroResult = {
  kcal: number;
  proteinG: number;
  carbG: number;
  fatG: number;
};

export function calculateMacros(inputs: {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: string;
  activityLevel: string;
  goalPercent: number;
  proteinPerKg: number;
  fatPercent: number;
}): MacroResult {
  const bmr =
    10 * inputs.weightKg +
    6.25 * inputs.heightCm -
    5 * inputs.age +
    (SEX_OFFSET[inputs.sex] ?? SEX_OFFSET["Jiné"]);
  const tdee = bmr * (ACTIVITY_MULTIPLIER[inputs.activityLevel] ?? 1.375);
  const kcal = tdee * (1 + inputs.goalPercent / 100);
  const proteinG = inputs.proteinPerKg * inputs.weightKg;
  const fatG = (kcal * inputs.fatPercent) / 100 / 9;
  const carbG = Math.max(0, (kcal - proteinG * 4 - fatG * 9) / 4);
  return {
    kcal: Math.round(kcal),
    proteinG: Math.round(proteinG),
    carbG: Math.round(carbG),
    fatG: Math.round(fatG),
  };
}

function NumberField({
  label,
  value,
  onChange,
  step,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  step?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Input
        type="number"
        inputMode="decimal"
        step={step ?? "1"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

// Purely local calculator state — none of these inputs carry a `name`, so
// nothing here posts through the surrounding <form> even though it's
// rendered inside one; only the "Spočítat" result gets written into the
// actual (named, controlled) kcal/protein/carb/fat fields via onCalculate.
export function MacroCalculatorFields({
  prefill,
  onCalculate,
}: {
  prefill: MacroCalculatorPrefill;
  onCalculate: (result: MacroResult) => void;
}) {
  const [weightKg, setWeightKg] = useState(prefill.weightKg?.toString() ?? "");
  const [heightCm, setHeightCm] = useState(prefill.heightCm?.toString() ?? "");
  const [age, setAge] = useState(prefill.age?.toString() ?? "");
  const [sex, setSex] = useState(prefill.sex ?? "");
  const [activityLevel, setActivityLevel] = useState(
    prefill.activityLevel ?? ""
  );
  const [goalPercent, setGoalPercent] = useState(
    (prefill.goal ? GOAL_PERCENT[prefill.goal] : undefined)?.toString() ?? "0"
  );
  const [proteinPerKg, setProteinPerKg] = useState("2.0");
  const [fatPercent, setFatPercent] = useState("25");

  const canCalculate =
    Number(weightKg) > 0 && Number(heightCm) > 0 && Number(age) > 0 && sex && activityLevel;

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-muted/50 p-3">
      <p className="text-xs font-medium text-muted-foreground">Kalkulačka maker</p>
      <div className="grid grid-cols-3 gap-2">
        <NumberField label="Váha (kg)" value={weightKg} onChange={setWeightKg} step="0.1" />
        <NumberField label="Výška (cm)" value={heightCm} onChange={setHeightCm} />
        <NumberField label="Věk" value={age} onChange={setAge} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Pohlaví</Label>
          <Select value={sex || undefined} onValueChange={(v) => setSex(v ?? "")}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Vyberte" />
            </SelectTrigger>
            <SelectContent>
              {SEX_OPTIONS.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Aktivita</Label>
          <Select
            value={activityLevel || undefined}
            onValueChange={(v) => setActivityLevel(v ?? "")}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Vyberte" />
            </SelectTrigger>
            <SelectContent>
              {ACTIVITY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <NumberField label="Cíl (% kcal)" value={goalPercent} onChange={setGoalPercent} />
        <NumberField
          label="Bílkoviny (g/kg)"
          value={proteinPerKg}
          onChange={setProteinPerKg}
          step="0.1"
        />
        <NumberField label="Tuky (% kcal)" value={fatPercent} onChange={setFatPercent} />
      </div>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={!canCalculate}
        onClick={() =>
          onCalculate(
            calculateMacros({
              weightKg: Number(weightKg),
              heightCm: Number(heightCm),
              age: Number(age),
              sex,
              activityLevel,
              goalPercent: Number(goalPercent),
              proteinPerKg: Number(proteinPerKg),
              fatPercent: Number(fatPercent),
            })
          )
        }
      >
        Spočítat
      </Button>
    </div>
  );
}
