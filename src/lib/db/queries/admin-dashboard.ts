import { createClient } from "@/lib/supabase/server";
import { getAssignmentIdsWithNutritionPlan } from "@/lib/db/queries/nutrition";
import { getAssignmentIdsWithTrainingPlan } from "@/lib/db/queries/training";

// One flat row per client_service_assignment the provider owns, annotated
// with whether a plan has been authored for it yet — the raw material the
// Přehled dashboard turns into its "Vyžaduje pozornost" feed (unpaid
// services, paid services still missing a plan) and its billing tiles.
// Deliberately not filtered by status here: an ended/paused assignment that
// was never paid is still money owed (same reasoning as
// getUnpaidAssignmentsSummary), and the page decides which rows matter per
// signal.
export type ProviderAssignmentOverview = {
  id: string;
  clientId: string;
  clientName: string;
  serviceName: string;
  category: "trenink" | "vyziva" | "regenerace";
  status: "active" | "paused" | "ended";
  priceCents: number | null;
  currency: string;
  paidAt: string | null;
  hasNutritionPlan: boolean;
  hasTrainingPlan: boolean;
};

export async function getProviderAssignmentsOverview(
  providerId: string
): Promise<ProviderAssignmentOverview[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_service_assignments")
    .select(
      `id, status, priceCents:price_cents, currency, paidAt:paid_at,
       client:clients ( id, name ),
       serviceType:service_types ( name, category )`
    )
    .eq("provider_id", providerId)
    .returns<
      {
        id: string;
        status: "active" | "paused" | "ended";
        priceCents: number | null;
        currency: string;
        paidAt: string | null;
        client: { id: string; name: string } | null;
        serviceType: {
          name: string;
          category: "trenink" | "vyziva" | "regenerace";
        } | null;
      }[]
    >();

  if (error) throw error;

  const rows = (data ?? []).filter((row) => row.client && row.serviceType);
  const ids = rows.map((row) => row.id);

  const [withNutrition, withTraining] = await Promise.all([
    getAssignmentIdsWithNutritionPlan(ids),
    getAssignmentIdsWithTrainingPlan(ids),
  ]);

  return rows
    .map((row) => ({
      id: row.id,
      clientId: row.client!.id,
      clientName: row.client!.name,
      serviceName: row.serviceType!.name,
      category: row.serviceType!.category,
      status: row.status,
      priceCents: row.priceCents,
      currency: row.currency,
      paidAt: row.paidAt,
      hasNutritionPlan: withNutrition.has(row.id),
      hasTrainingPlan: withTraining.has(row.id),
    }))
    .sort((a, b) => a.clientName.localeCompare(b.clientName, "cs"));
}

export type RecentClientIntake = {
  clientId: string;
  clientName: string;
  submittedAt: string;
};

// Clients who finished their own "Něco o mě" intake wizard recently — the
// dashboard's "someone new filled in their questionnaire" signal. RLS
// (client_anamnesis_select_provider) already scopes this to the provider's
// own clients; the explicit providerId filter below just matches this
// codebase's convention of not leaning on RLS alone.
export async function getRecentClientIntakes(
  providerId: string,
  sinceDays = 21
): Promise<RecentClientIntake[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_anamnesis")
    .select(
      `submittedByClientAt:submitted_by_client_at,
       client:clients ( id, name, providerId:provider_id )`
    )
    .not("submitted_by_client_at", "is", null)
    .order("submitted_by_client_at", { ascending: false })
    .returns<
      {
        submittedByClientAt: string;
        client: { id: string; name: string; providerId: string } | null;
      }[]
    >();

  if (error) throw error;

  const cutoff = Date.now() - sinceDays * 86_400_000;

  return (data ?? [])
    .filter((row) => row.client && row.client.providerId === providerId)
    .filter((row) => new Date(row.submittedByClientAt).getTime() >= cutoff)
    .map((row) => ({
      clientId: row.client!.id,
      clientName: row.client!.name,
      submittedAt: row.submittedByClientAt,
    }));
}

export type ClientNearGoalWeight = {
  clientId: string;
  clientName: string;
  primaryGoal: "hubnutí" | "nárůst hmotnosti";
  targetWeightKg: number;
  latestWeightKg: number;
};

// A flat ±1 kg margin, not a % of target — plain thresholds over percentage
// math, same preference this codebase already shows elsewhere (relativeDays,
// plural helpers in admin/page.tsx).
const GOAL_WEIGHT_MARGIN_KG = 1;

// Clients closing in on their stated weight goal — the dashboard's "this
// might be a hubnutí→udržení (or nárůst→udržení) conversation" signal.
// udržení váhy/rekompozice/výkon have no single weight axis to be "near," so
// they're excluded, same reasoning as formatGoalProgress (src/lib/goal.ts).
export async function getClientsNearGoalWeight(
  providerId: string
): Promise<ClientNearGoalWeight[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_anamnesis")
    .select(
      `primaryGoal:primary_goal, targetWeightKg:target_weight_kg,
       client:clients ( id, name, providerId:provider_id )`
    )
    .in("primary_goal", ["hubnutí", "nárůst hmotnosti"])
    .not("target_weight_kg", "is", null)
    .returns<
      {
        primaryGoal: "hubnutí" | "nárůst hmotnosti";
        targetWeightKg: number;
        client: { id: string; name: string; providerId: string } | null;
      }[]
    >();

  if (error) throw error;

  const candidates = (data ?? []).filter(
    (row) => row.client && row.client.providerId === providerId
  );
  if (candidates.length === 0) return [];

  const clientIds = candidates.map((row) => row.client!.id);

  const { data: measurementRows, error: measurementsError } = await supabase
    .from("client_measurements")
    .select("clientId:client_id, weightKg:weight_kg")
    .in("client_id", clientIds)
    .order("measured_at", { ascending: true })
    .returns<{ clientId: string; weightKg: number }[]>();

  if (measurementsError) throw measurementsError;

  // Ascending order means the last write per client ends up as its latest
  // weigh-in — same bulk-then-reduce-in-JS shape as
  // getProviderAssignmentsOverview above.
  const latestWeightByClient = new Map<string, number>();
  for (const row of measurementRows ?? []) {
    latestWeightByClient.set(row.clientId, row.weightKg);
  }

  const results: ClientNearGoalWeight[] = [];
  for (const row of candidates) {
    const latestWeightKg = latestWeightByClient.get(row.client!.id);
    if (latestWeightKg == null) continue;

    const withinMargin =
      row.primaryGoal === "hubnutí"
        ? latestWeightKg <= row.targetWeightKg + GOAL_WEIGHT_MARGIN_KG
        : latestWeightKg >= row.targetWeightKg - GOAL_WEIGHT_MARGIN_KG;
    if (!withinMargin) continue;

    results.push({
      clientId: row.client!.id,
      clientName: row.client!.name,
      primaryGoal: row.primaryGoal,
      targetWeightKg: row.targetWeightKg,
      latestWeightKg,
    });
  }

  return results;
}
