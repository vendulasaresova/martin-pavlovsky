"use client";

import { useState } from "react";

import { DatePickerField } from "@/components/date-picker-field";
import { FileDropzone } from "@/components/file-dropzone";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { todayDateString } from "@/lib/date";
import { cn } from "@/lib/utils";

export type MeasurementKind = "weight" | "inbody";

// One "Přidat měření" form for both kinds of entry — date, hmotnost and
// poznámka first (shared by both), then the choice between a plain home weigh-in and an
// InBody scan, which reveals the body-composition fields. Replaces the
// former pair of separate dialogs/buttons in both the admin client detail
// and the client zone. The chosen kind goes out as the `kind` field; the
// caller's submit handler routes the FormData to the matching server action
// (see submitMeasurement below) — both actions read the same field names.
export function MeasurementFormFields({
  idPrefix,
  defaultKind = "weight",
}: {
  idPrefix: string;
  // Preselected by the "+" next to Historie vážení / Historie InBody.
  defaultKind?: MeasurementKind;
}) {
  const [kind, setKind] = useState<MeasurementKind>(defaultKind);
  const id = (name: string) => `${idPrefix}-${name}`;

  return (
    <>
      <input type="hidden" name="kind" value={kind} />

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={id("date")}>Datum</Label>
          <DatePickerField id={id("date")} name="measuredAt" defaultValue={todayDateString()} />
        </div>
        <NumberField id={id("weightKg")} name="weightKg" label="Hmotnost" unit="kg" placeholder="82.5" />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={id("note")}>Poznámka</Label>
        <Input id={id("note")} name="note" placeholder="Volitelné — ráno nalačno…" />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Typ měření</Label>
        {/* Bordered options, not the Tréninky / Plány pill switch: that one
            switches a page view, this is an answer in a form — styled like
            the fields around it, full width, easy to hit on a phone. */}
        <div role="radiogroup" className="grid grid-cols-2 gap-2">
          <KindOption selected={kind === "weight"} onSelect={() => setKind("weight")}>
            Vážení doma
          </KindOption>
          <KindOption selected={kind === "inbody"} onSelect={() => setKind("inbody")}>
            InBody
          </KindOption>
        </div>
      </div>

      {kind === "inbody" && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <NumberField id={id("smmKg")} name="smmKg" label="Svalová hmota (SMM)" unit="kg" placeholder="35.2" />
            <NumberField id={id("fatMassKg")} name="fatMassKg" label="Tuková hmota" unit="kg" placeholder="18.4" />
            <NumberField id={id("bodyFatPercent")} name="bodyFatPercent" label="Tuk" unit="%" placeholder="22.3" />
            <NumberField id={id("bmi")} name="bmi" label="BMI" unit="" placeholder="24.1" />
            <NumberField
              id={id("visceralFatLevel")}
              name="visceralFatLevel"
              label="Viscerální tuk"
              unit="úroveň"
              step="1"
              placeholder="7"
            />
            <NumberField
              id={id("totalBodyWaterL")}
              name="totalBodyWaterL"
              label="Voda v těle"
              unit="l"
              placeholder="41.6"
            />
            <NumberField
              id={id("inbodyScore")}
              name="inbodyScore"
              label="InBody skóre"
              unit="/ 100"
              step="1"
              placeholder="78"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={id("report")}>Protokol z InBody (nepovinné)</Label>
            <FileDropzone
              id={id("report")}
              name="report"
              accept="application/pdf,image/jpeg,image/png,image/webp,image/heic"
              maxBytes={7 * 1024 * 1024}
              hint="PDF nebo fotka, maximálně 7 MB"
            />
          </div>
        </>
      )}

    </>
  );
}

// Routes the submitted form to the weigh-in or the InBody server action,
// depending on the kind picked in MeasurementFormFields.
export function submitMeasurement(
  formData: FormData,
  actions: Record<MeasurementKind, (formData: FormData) => Promise<void>>
) {
  const kind: MeasurementKind = formData.get("kind") === "inbody" ? "inbody" : "weight";
  return actions[kind](formData);
}

function KindOption({
  selected,
  onSelect,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors",
        selected ? "border-foreground bg-muted" : "border-input text-muted-foreground hover:bg-muted/50"
      )}
    >
      {children}
    </button>
  );
}

function NumberField({
  id,
  name,
  label,
  unit,
  step = "0.1",
  placeholder,
}: {
  id: string;
  name: string;
  label: string;
  unit: string;
  step?: string;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <InputGroup>
        <InputGroupInput
          id={id}
          name={name}
          type="number"
          inputMode="decimal"
          step={step}
          min="0"
          required
          placeholder={placeholder}
        />
        {unit && (
          <InputGroupAddon align="inline-end">
            <InputGroupText>{unit}</InputGroupText>
          </InputGroupAddon>
        )}
      </InputGroup>
    </div>
  );
}
