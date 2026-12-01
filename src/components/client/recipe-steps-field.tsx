"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";

import { Button } from "@/design-system/atoms/button";
import { IconButton } from "@/design-system/atoms/icon-button";
import { Textarea } from "@/design-system/atoms/textarea";
import { Field, Fieldset } from "@/design-system/molecules/field";

const MAX_STEPS = 15;

// The recipe's Postup as one field per step (Krok 1, Krok 2, ...), each
// removable, plus "Přidat krok". All are named "steps", so the server reads
// them in order with formData.getAll("steps"). Used when adding and when
// editing a client's own recipe.
export function RecipeStepsField({ initial = [""] }: { initial?: string[] }) {
  // Each step keeps its own id, so removing one doesn't shift what's typed
  // in the others.
  const [steps, setSteps] = useState(() =>
    (initial.length > 0 ? initial : [""]).map((text, index) => ({ id: index, text }))
  );

  return (
    <Fieldset legend="Postup">
      <div className="flex flex-col gap-3">
        {steps.map((step, index) => (
          <Field
            key={step.id}
            label={`Krok ${index + 1}`}
            labelAction={
              steps.length > 1 && (
                <IconButton
                  size="sm"
                  aria-label={`Odebrat krok ${index + 1}`}
                  onClick={() => setSteps((prev) => prev.filter((s) => s.id !== step.id))}
                >
                  <X />
                </IconButton>
              )
            }
          >
            <Textarea
              name="steps"
              rows={2}
              defaultValue={step.text}
              placeholder={index === 0 ? "Třeba: Vločky zalij horkou vodou." : undefined}
              required={index === 0}
            />
          </Field>
        ))}
        {steps.length < MAX_STEPS && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full sm:w-auto sm:self-start"
            onClick={() =>
              setSteps((prev) => [...prev, { id: Math.max(-1, ...prev.map((s) => s.id)) + 1, text: "" }])
            }
          >
            <Plus />
            Přidat krok
          </Button>
        )}
      </div>
    </Fieldset>
  );
}
