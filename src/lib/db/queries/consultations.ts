import { createClient } from "@/lib/supabase/server";

export type ClientConsultation = {
  id: string;
  occurredAt: string; // "YYYY-MM-DD"
  notes: string | null; // rich-text HTML, or null if not written up yet
  createdAt: string;
};

// Provider-private (see schema.ts) — newest first, a flat log rather than
// a scheduled/upcoming split, since these aren't time-blocked bookings.
export async function getClientConsultations(
  clientId: string
): Promise<ClientConsultation[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_consultations")
    .select("id, occurredAt:occurred_at, notes, createdAt:created_at")
    .eq("client_id", clientId)
    .order("occurred_at", { ascending: false })
    .returns<ClientConsultation[]>();

  if (error) throw error;
  return data ?? [];
}
