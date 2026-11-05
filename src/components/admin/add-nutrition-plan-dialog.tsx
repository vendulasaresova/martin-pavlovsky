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
import { Button } from "@/components/ui/button";

const EMPTY_PREFILL: MacroCalculatorPrefill = {
  weightKg: null,
  heightCm: null,
  age: null,
  sex: null,
  ffmKg: null,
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
  paid = true,
}: {
  target: NutritionPlanTarget;
  macroPrefill?: MacroCalculatorPrefill | null;
  // False shows FormDialog's "tahle služba ještě není zaplacená" confirm
  // step first. Defaults true (no extra click) rather than false, so a
  // caller that doesn't know/care about payment status — there isn't one
  // today — doesn't start asking unprompted.
  paid?: boolean;
}) {
  // Controlled (not just defaultValue) so "Spočítat" can fill them — the
  // admin can still freely retype over whatever the calculator suggested.
  const [dailyKcal, setDailyKcal] = useState("");
  const [proteinG, setProteinG] = useState("");
  const [carbG, setCarbG] = useState("");
  const [fatG, setFatG] = useState("");
  const [pal, setPal] = useState<string | null>(null);
  const [deficitSurplus, setDeficitSurplus] = useState("0");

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
      description="Denní makro cíle. Rozpis jednotlivých jídel doplníš později."
      action={action}
      // createNutritionPlan redirects straight to the plan editor on
      // success, which unmounts this dialog — no manual close needed.
      autoClose={false}
      // The real "confirm" moment is right under the macro-split preview
      // below, once there's actually something to confirm — not a generic
      // button stranded at the bottom of the whole dialog.
      hideFooterSubmit
      confirmUnpaid={
        paid
          ? undefined
          : {
              description:
                "Klient za tuhle službu ještě nezaplatil. Chceš plán i přesto rovnou vytvořit?",
            }
      }
    >
      <MacroCalculatorFields
        prefill={macroPrefill ?? EMPTY_PREFILL}
        onCalculate={(result) => {
          setDailyKcal(String(result.kcal));
          setProteinG(String(result.proteinG));
          setCarbG(String(result.carbG));
          setFatG(String(result.fatG));
          setPal(result.pal);
          setDeficitSurplus(String(result.deficitSurplus));
        }}
      />

      {(Number(proteinG) || Number(carbG) || Number(fatG)) > 0 && (
        <div className="flex flex-col gap-3">
          <div className="rounded-lg border border-dashed border-border p-3">
            <MacroSplitRing
              dailyKcal={Number(dailyKcal) || 0}
              proteinG={Number(proteinG) || 0}
              carbG={Number(carbG) || 0}
              fatG={Number(fatG) || 0}
              size="sm"
            />
          </div>
          <Button type="submit" size="sm">
            Vytvořit plán
          </Button>
        </div>
      )}

      {/* The actual submitted values — step 1 (CEP) and step 2 (macro
          split) of MacroCalculatorFields above are the only editors for
          these now, so they don't need their own visible duplicate here,
          just the named fields the surrounding <form action> reads. */}
      <input type="hidden" name="dailyKcal" value={dailyKcal} />
      <input type="hidden" name="proteinG" value={proteinG} />
      <input type="hidden" name="carbG" value={carbG} />
      <input type="hidden" name="fatG" value={fatG} />
      <input type="hidden" name="pal" value={pal ?? ""} />
      <input type="hidden" name="deficitSurplus" value={deficitSurplus} />
    </FormDialog>
  );
}
