"use client";

import { useState } from "react";

import {
  createNutritionPlan,
  createNutritionPlanForClient,
} from "@/app/admin/clients/actions";
import {
  MacroCalculatorFields,
  type MacroCalculatorPrefill,
} from "@/components/admin/macro-calculator";
import { FormDialog } from "@/components/admin/form-dialog";
import { MacroSplitRing } from "@/components/nutrition-macro-ring";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";

const EMPTY_PREFILL: MacroCalculatorPrefill = {
  weightKg: null,
  heightCm: null,
  age: null,
  sex: null,
  activityLevel: null,
  goal: null,
};

// Nutrition plans hang off a "cyclic" vyziva assignment (see
// vyzivaAssignments on the client detail page). A client who only has
// reactive vyziva consultations (vstupní/kontrolní konzultace) doesn't have
// that assignment yet — `target: "client"` creates it together with the
// plan in one step, instead of requiring a detour through "Přidat službu".
type NutritionPlanTarget =
  | { type: "assignment"; assignmentId: string }
  | { type: "client"; clientId: string; serviceTypeId: string };

export function AddNutritionPlanDialog({
  target,
  macroPrefill,
}: {
  target: NutritionPlanTarget;
  macroPrefill?: MacroCalculatorPrefill | null;
}) {
  // Controlled (not just defaultValue) so "Spočítat" can fill them — the
  // admin can still freely retype over whatever the calculator suggested.
  const [dailyKcal, setDailyKcal] = useState("");
  const [proteinG, setProteinG] = useState("");
  const [carbG, setCarbG] = useState("");
  const [fatG, setFatG] = useState("");

  const action =
    target.type === "assignment"
      ? createNutritionPlan.bind(null, target.assignmentId)
      : createNutritionPlanForClient.bind(
          null,
          target.clientId,
          target.serviceTypeId
        );

  return (
    <FormDialog
      trigger="+ Přidat výživový plán"
      title="Přidat výživový plán"
      contentClassName="sm:max-w-md"
      description="Denní makro cíle. Rozpis jednotlivých jídel doplníš později."
      action={action}
      // createNutritionPlan redirects straight to the plan editor on
      // success, which unmounts this dialog — no manual close needed.
      autoClose={false}
    >
      <MacroCalculatorFields
        prefill={macroPrefill ?? EMPTY_PREFILL}
        onCalculate={(result) => {
          setDailyKcal(String(result.kcal));
          setProteinG(String(result.proteinG));
          setCarbG(String(result.carbG));
          setFatG(String(result.fatG));
        }}
      />

      {(Number(proteinG) || Number(carbG) || Number(fatG)) > 0 && (
        <div className="rounded-lg border border-dashed border-border p-3">
          <MacroSplitRing
            dailyKcal={Number(dailyKcal) || 0}
            proteinG={Number(proteinG) || 0}
            carbG={Number(carbG) || 0}
            fatG={Number(fatG) || 0}
            size="sm"
          />
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="dailyKcal">Denní příjem</Label>
        <InputGroup>
          <InputGroupInput
            id="dailyKcal"
            name="dailyKcal"
            type="number"
            min="0"
            required
            placeholder="2000"
            value={dailyKcal}
            onChange={(e) => setDailyKcal(e.target.value)}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupText>kcal</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="proteinG">Bílkoviny</Label>
          <InputGroup>
            <InputGroupInput
              id="proteinG"
              name="proteinG"
              type="number"
              min="0"
              required
              placeholder="150"
              value={proteinG}
              onChange={(e) => setProteinG(e.target.value)}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText>g</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="carbG">Sacharidy</Label>
          <InputGroup>
            <InputGroupInput
              id="carbG"
              name="carbG"
              type="number"
              min="0"
              required
              placeholder="200"
              value={carbG}
              onChange={(e) => setCarbG(e.target.value)}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText>g</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="fatG">Tuky</Label>
          <InputGroup>
            <InputGroupInput
              id="fatG"
              name="fatG"
              type="number"
              min="0"
              required
              placeholder="70"
              value={fatG}
              onChange={(e) => setFatG(e.target.value)}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText>g</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
        </div>
      </div>
    </FormDialog>
  );
}
