import { createClient } from "@/lib/supabase/server";

export type ClientInbodyMeasurement = {
  id: string;
  measuredAt: string; // "YYYY-MM-DD"
  weightKg: number;
  smmKg: number;
  fatMassKg: number;
  bodyFatPercent: number;
  bmi: number;
  visceralFatLevel: number;
  totalBodyWaterL: number;
  inbodyScore: number;
  note: string | null;
  reportPath: string | null;
};

const COLUMNS = `id, measuredAt:measured_at, weightKg:weight_kg, smmKg:smm_kg,
  fatMassKg:fat_mass_kg, bodyFatPercent:body_fat_percent, bmi,
  visceralFatLevel:visceral_fat_level, totalBodyWaterL:total_body_water_l,
  inbodyScore:inbody_score, note, reportPath:report_path`;

// Shared between the admin client detail page and the client zone —
// RLS (client_inbody_measurements_select_provider / _select_client) scopes
// each caller to what they're allowed to see, same pattern as
// getClientMeasurements. Ascending so the first row is always the baseline
// scan (charts read it as "start" vs "latest" = last row).
export async function getClientInbodyMeasurements(
  clientId: string
): Promise<ClientInbodyMeasurement[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_inbody_measurements")
    .select(COLUMNS)
    .eq("client_id", clientId)
    .order("measured_at", { ascending: true })
    .returns<ClientInbodyMeasurement[]>();

  if (error) throw error;
  return data ?? [];
}
