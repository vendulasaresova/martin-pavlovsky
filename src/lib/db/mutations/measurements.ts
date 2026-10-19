import type { SupabaseClient } from "@supabase/supabase-js";

// Shared between the admin ("add a measurement for this client") and
// client ("add my own measurement") server actions — same fields, same
// validation, same insert shape either way. Only clientId resolution,
// the redirect target on invalid input, and which paths get revalidated
// differ per caller, so those stay in admin/clients/actions.ts and
// client/actions.ts respectively.

export type MeasurementInput = {
  measuredAt: string;
  weightKg: number;
  note: string | null;
};

export function parseMeasurementInput(
  formData: FormData
): MeasurementInput | null {
  const measuredAt = String(formData.get("measuredAt") ?? "");
  const weightKg = Number(formData.get("weightKg"));
  const note = String(formData.get("note") ?? "").trim() || null;

  if (!measuredAt || !Number.isFinite(weightKg) || weightKg <= 0) return null;
  return { measuredAt, weightKg, note };
}

export function insertMeasurement(
  supabase: SupabaseClient,
  clientId: string,
  input: MeasurementInput
) {
  return supabase.from("client_measurements").insert({
    client_id: clientId,
    measured_at: input.measuredAt,
    weight_kg: input.weightKg,
    note: input.note,
  });
}

// One row per InBody scan, transcribed from the printout — see schema.ts's
// clientInbodyMeasurements comment for why every field is required. Unlike
// MeasurementInput, 0 is a valid reading here (not "not filled in yet"),
// hence `>= 0` rather than `> 0`.
export type InbodyMeasurementInput = {
  measuredAt: string;
  weightKg: number;
  smmKg: number;
  fatMassKg: number;
  bodyFatPercent: number;
  bmi: number;
  visceralFatLevel: number;
  totalBodyWaterL: number;
  inbodyScore: number;
  note: string | null;
};

export function parseInbodyMeasurementInput(
  formData: FormData
): InbodyMeasurementInput | null {
  const measuredAt = String(formData.get("measuredAt") ?? "");
  const weightKg = Number(formData.get("weightKg"));
  const smmKg = Number(formData.get("smmKg"));
  const fatMassKg = Number(formData.get("fatMassKg"));
  const bodyFatPercent = Number(formData.get("bodyFatPercent"));
  const bmi = Number(formData.get("bmi"));
  const visceralFatLevel = Number(formData.get("visceralFatLevel"));
  const totalBodyWaterL = Number(formData.get("totalBodyWaterL"));
  const inbodyScore = Number(formData.get("inbodyScore"));
  const note = String(formData.get("note") ?? "").trim() || null;

  const values = [
    weightKg,
    smmKg,
    fatMassKg,
    bodyFatPercent,
    bmi,
    visceralFatLevel,
    totalBodyWaterL,
    inbodyScore,
  ];
  if (!measuredAt || !values.every((n) => Number.isFinite(n) && n >= 0)) {
    return null;
  }

  return {
    measuredAt,
    weightKg,
    smmKg,
    fatMassKg,
    bodyFatPercent,
    bmi,
    visceralFatLevel,
    totalBodyWaterL,
    inbodyScore,
    note,
  };
}

export function insertInbodyMeasurement(
  supabase: SupabaseClient,
  clientId: string,
  input: InbodyMeasurementInput,
  reportPath: string | null = null
) {
  return supabase.from("client_inbody_measurements").insert({
    client_id: clientId,
    measured_at: input.measuredAt,
    weight_kg: input.weightKg,
    smm_kg: input.smmKg,
    fat_mass_kg: input.fatMassKg,
    body_fat_percent: input.bodyFatPercent,
    bmi: input.bmi,
    visceral_fat_level: input.visceralFatLevel,
    total_body_water_l: input.totalBodyWaterL,
    inbody_score: input.inbodyScore,
    note: input.note,
    report_path: reportPath,
  });
}
