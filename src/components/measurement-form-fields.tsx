"use client";

import { useState } from "react";

import { DatePickerField } from "@/design-system/molecules/date-picker-field";
import { FileDropzone } from "@/design-system/molecules/file-dropzone";
import { Input } from "@/design-system/atoms/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/design-system/molecules/input-group";
import { todayDateString } from "@/lib/date";
import { Field } from "@/design-system/molecules/field";
import { ToggleGroup, ToggleGroupItem } from "@/design-system/molecules/toggle-group";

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
        <Field label="Datum" htmlFor={id("date")}>
          <DatePickerField id={id("date")} name="measuredAt" defaultValue={todayDateString()} />
        </Field>
        <NumberField id={id("weightKg")} name="weightKg" label="Hmotnost" unit="kg" placeholder="82.5" />
      </div>

      <Field label="Poznámka" htmlFor={id("note")}>
        <Input id={id("note")} name="note" placeholder="Volitelné, např. ráno nalačno…" />
      </Field>

      <Field label="Typ měření">
        {/* Bordered options, not the Tréninky / Plány pill switch: that one
            switches a page view, this is an answer in a form — styled like
            the fields around it, full width, easy to hit on a phone. */}
        <ToggleGroup
          variant="card"
          value={kind}
          onValueChange={(next) => setKind(next as typeof kind)}
          className="grid-cols-2"
        >
          <ToggleGroupItem value="weight" className="justify-center font-medium">
            Vážení doma
          </ToggleGroupItem>
          <ToggleGroupItem value="inbody" className="justify-center font-medium">
            InBody
          </ToggleGroupItem>
        </ToggleGroup>
      </Field>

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
          <Field label="Protokol z InBody (nepovinné)" htmlFor={id("report")}>
            <FileDropzone
              id={id("report")}
              name="report"
              accept="application/pdf,image/jpeg,image/png,image/webp,image/heic"
              maxBytes={7 * 1024 * 1024}
              hint="PDF nebo fotka, maximálně 7 MB"
            />
          </Field>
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
    <Field label={<>{label}</>} htmlFor={id}>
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
    </Field>
  );
}
