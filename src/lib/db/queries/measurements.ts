import { createClient } from "@/lib/supabase/server";

export type ClientMeasurement = {
  id: string;
  measuredAt: string; // "YYYY-MM-DD"
  weightKg: number;
  note: string | null;
};

// Shared between the admin client detail page and the client zone overview —
// RLS (client_measurements_select_provider / _select_client) scopes each
// caller to what they're allowed to see, so this needs no providerId/role
// param (same pattern as getClientAssignments in client-dashboard.ts).
export async function getClientMeasurements(
  clientId: string
): Promise<ClientMeasurement[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_measurements")
    .select("id, measuredAt:measured_at, weightKg:weight_kg, note")
    .eq("client_id", clientId)
    .order("measured_at", { ascending: true })
    .returns<ClientMeasurement[]>();

  if (error) throw error;
  return data ?? [];
}
