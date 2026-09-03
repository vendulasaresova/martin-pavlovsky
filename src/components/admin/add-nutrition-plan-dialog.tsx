"use client";

import { useState } from "react";

import { createNutritionPlan } from "@/app/admin/clients/actions";
import {
  MacroCalculatorFields,
  type MacroCalculatorPrefill,
} from "@/components/admin/macro-calculator";
import { MacroSplitRing } from "@/components/nutrition-macro-ring";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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

export function AddNutritionPlanDialog({
  assignmentId,
  macroPrefill,
}: {
  assignmentId: string;
  macroPrefill?: MacroCalculatorPrefill | null;
}) {
  const [open, setOpen] = useState(false);
  const action = createNutritionPlan.bind(null, assignmentId);

  // Controlled (not just defaultValue) so "Spočítat" can fill them — the
  // admin can still freely retype over whatever the calculator suggested.
  const [dailyKcal, setDailyKcal] = useState("");
  const [proteinG, setProteinG] = useState("");
  const [carbG, setCarbG] = useState("");
  const [fatG, setFatG] = useState("");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        + Přidat výživový plán
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Přidat výživový plán</DialogTitle>
        </DialogHeader>
        {/* createNutritionPlan redirects straight to the plan editor on
            success, which unmounts this dialog — no manual close needed. */}
        <form action={action} className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            Denní makro cíle. Rozpis jednotlivých jídel doplníš později.
          </p>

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
          <DialogFooter>
            <Button type="submit">Přidat</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
