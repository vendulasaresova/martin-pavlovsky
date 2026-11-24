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
  category: "trenink" | "vyziva" | "regenerace" | "kineziotejping";
  status: "active" | "paused" | "ended";
  priceCents: number | null;
  currency: string;
  paidAt: string | null;
  hasNutritionPlan: boolean;
  hasTrainingPlan: boolean;
  // (modeOverride ?? service's own defaultMode) === "cyclic" — same
  // effective-mode rule the client page already uses to split
  // vyzivaAssignments (admin/clients/[id]/page.tsx). Only a cyclic vyziva
  // service (Nutriční plán) is meant to carry a jídelníček; a reactive one
  // (Konzultace) is a one-off meeting and never will — attention.ts needs
  // this to not flag those as "paid bez jídelníčku".
  isCyclic: boolean;
};

export async function getProviderAssignmentsOverview(
  providerId: string
): Promise<ProviderAssignmentOverview[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_service_assignments")
    .select(
      `id, status, priceCents:price_cents, currency, paidAt:paid_at,
       modeOverride:mode_override,
       client:clients ( id, name ),
       serviceType:service_types ( name, category, defaultMode:default_mode )`
    )
    .eq("provider_id", providerId)
    .returns<
      {
        id: string;
        status: "active" | "paused" | "ended";
        priceCents: number | null;
        currency: string;
        paidAt: string | null;
        modeOverride: "cyclic" | "reactive" | null;
        client: { id: string; name: string } | null;
        serviceType: {
          name: string;
          category: "trenink" | "vyziva" | "regenerace" | "kineziotejping";
          defaultMode: "cyclic" | "reactive";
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
      isCyclic: (row.modeOverride ?? row.serviceType!.defaultMode) === "cyclic",
    }))
    .sort((a, b) => a.clientName.localeCompare(b.clientName, "cs"));
}

export type PendingBookingPayment = {
  id: string;
  clientId: string;
  clientName: string;
  serviceName: string;
  depositAmountCents: number;
  currency: string;
};

// Bookings made through createClientBooking (client/actions.ts) still
// waiting on the trainer to see the QR transfer land and tick it off
// (confirmBookingPayment, admin/clients/actions.ts) — the booking
// equivalent of getProviderAssignmentsOverview's unpaid assignments above,
// surfaced the same way on the dashboard's "Vyžaduje pozornost" feed.
export async function getPendingBookingPayments(
  providerId: string
): Promise<PendingBookingPayment[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("calendar_events")
    .select(
      `id, depositAmountCents:deposit_amount_cents,
       client:clients ( id, name ), serviceType:service_types ( name ),
       assignment:client_service_assignments ( currency )`
    )
    .eq("provider_id", providerId)
    .not("deposit_amount_cents", "is", null)
    .is("paid_at", null)
    .neq("status", "cancelled")
    .order("starts_at", { ascending: true })
    .returns<
      {
        id: string;
        depositAmountCents: number;
        client: { id: string; name: string } | null;
        serviceType: { name: string } | null;
        assignment: { currency: string } | null;
      }[]
    >();

  if (error) throw error;

  return (data ?? [])
    .filter((row) => row.client)
    .map((row) => ({
      id: row.id,
      clientId: row.client!.id,
      clientName: row.client!.name,
      serviceName: row.serviceType?.name ?? "Rezervace",
      depositAmountCents: row.depositAmountCents,
      currency: row.assignment?.currency ?? "CZK",
    }));
}

export type FreeBooking = {
  id: string;
  clientId: string;
  clientName: string;
  startsAt: string;
};

// A newly booked Úvodní setkání (price_cents 0 on its assignment) — the
// one bookable service with nothing to collect, so it never shows up via
// the unpaid-assignment feed the way every paid booking already does
// (correctly so, after today's fix: there's genuinely nothing to pay).
// Without its own signal a free booking could land unnoticed, so this is
// its own one-shot notice instead, dismissed by acknowledgeFreeBooking
// (admin/clients/actions.ts) — only still-upcoming ones, so a booking that
// already happened without being ticked off doesn't linger forever.
export async function getFreeBookings(providerId: string): Promise<FreeBooking[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("calendar_events")
    .select(
      `id, startsAt:starts_at,
       client:clients ( id, name ),
       assignment:client_service_assignments ( priceCents:price_cents )`
    )
    .eq("provider_id", providerId)
    .gt("starts_at", new Date().toISOString())
    .neq("status", "cancelled")
    .is("free_booking_acked_at", null)
    .order("starts_at", { ascending: true })
    .returns<
      {
        id: string;
        startsAt: string;
        client: { id: string; name: string } | null;
        assignment: { priceCents: number | null } | null;
      }[]
    >();

  if (error) throw error;

  return (data ?? [])
    .filter((row) => row.client && row.assignment?.priceCents === 0)
    .map((row) => ({
      id: row.id,
      clientId: row.client!.id,
      clientName: row.client!.name,
      startsAt: row.startsAt,
    }));
}

export type PendingBookingRefund = {
  id: string;
  clientId: string;
  clientName: string;
  serviceName: string;
  refundCents: number;
  currency: string;
};

// Cancelled bookings that left money owed back to the client
// (cancelMyBooking, client/actions.ts) and that the trainer hasn't sent back
// and ticked off yet (resolveBookingRefund, admin/clients/actions.ts) — the
// manual-refund "upozornění" the storno design asked for.
export async function getPendingBookingRefunds(
  providerId: string
): Promise<PendingBookingRefund[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("calendar_events")
    .select(
      `id, refundCents:refund_cents,
       client:clients ( id, name ), serviceType:service_types ( name ),
       assignment:client_service_assignments ( currency )`
    )
    .eq("provider_id", providerId)
    .not("refund_cents", "is", null)
    .is("refund_resolved_at", null)
    .returns<
      {
        id: string;
        refundCents: number;
        client: { id: string; name: string } | null;
        serviceType: { name: string } | null;
        assignment: { currency: string } | null;
      }[]
    >();

  if (error) throw error;

  return (data ?? [])
    .filter((row) => row.client)
    .map((row) => ({
      id: row.id,
      clientId: row.client!.id,
      clientName: row.client!.name,
      serviceName: row.serviceType?.name ?? "Rezervace",
      refundCents: row.refundCents,
      currency: row.assignment?.currency ?? "CZK",
    }));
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
//
// Excludes rows the provider already acknowledged (acknowledgeClientIntake,
// admin/clients/actions.ts) — unless submittedByClientAt is *newer* than
// that acknowledgement, which means the client resubmitted since, so it's
// a new signal and shows up again.
export async function getRecentClientIntakes(
  providerId: string,
  sinceDays = 21
): Promise<RecentClientIntake[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_anamnesis")
    .select(
      `submittedByClientAt:submitted_by_client_at,
       intakeAcknowledgedAt:intake_acknowledged_at,
       client:clients ( id, name, providerId:provider_id )`
    )
    .not("submitted_by_client_at", "is", null)
    .order("submitted_by_client_at", { ascending: false })
    .returns<
      {
        submittedByClientAt: string;
        intakeAcknowledgedAt: string | null;
        client: { id: string; name: string; providerId: string } | null;
      }[]
    >();

  if (error) throw error;

  const cutoff = Date.now() - sinceDays * 86_400_000;

  return (data ?? [])
    .filter((row) => row.client && row.client.providerId === providerId)
    .filter((row) => new Date(row.submittedByClientAt).getTime() >= cutoff)
    .filter(
      (row) =>
        !row.intakeAcknowledgedAt ||
        new Date(row.intakeAcknowledgedAt).getTime() <
          new Date(row.submittedByClientAt).getTime()
    )
    .map((row) => ({
      clientId: row.client!.id,
      clientName: row.client!.name,
      submittedAt: row.submittedByClientAt,
    }));
}

export type RecentSelfClaim = {
  clientId: string;
  clientName: string;
  requestedAt: string;
};

// Clients who used /zalozit-pristup themselves instead of waiting for the
// admin's own "Pozvat" — the dashboard's "someone signed themselves up"
// signal. Only counts once they've actually finished claiming it
// (authUserId set), not merely requested the e-mail — requesting one that
// never gets clicked isn't worth an attention item. Unlike the intake
// item, this can't fire a second time for the same client (claiming an
// account is a one-time thing), so a plain acknowledged-at null check is
// enough — no "newer than" comparison needed.
export async function getRecentSelfClaims(
  providerId: string
): Promise<RecentSelfClaim[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("clients")
    .select(
      `id, name, providerId:provider_id,
       selfRequestedAt:self_requested_at,
       selfClaimAcknowledgedAt:self_claim_acknowledged_at,
       authUserId:auth_user_id`
    )
    .eq("provider_id", providerId)
    .not("self_requested_at", "is", null)
    .not("auth_user_id", "is", null)
    .is("self_claim_acknowledged_at", null)
    .returns<
      {
        id: string;
        name: string;
        providerId: string;
        selfRequestedAt: string;
        selfClaimAcknowledgedAt: string | null;
        authUserId: string | null;
      }[]
    >();

  if (error) throw error;

  return (data ?? []).map((row) => ({
    clientId: row.id,
    clientName: row.name,
    requestedAt: row.selfRequestedAt,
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

// A plan Martin started but hasn't shown the client yet (koncept, see
// nutritionPlans/trainingPlans.publishedAt): a reminder in "Vyžaduje
// pozornost" so a finished plan doesn't sit unpublished while the client
// keeps looking at "připravuju". Archived nutrition plans and booked
// trainings' content (source_plan_id set) are never a koncept worth flagging.
export type DraftPlan = {
  id: string;
  kind: "nutrition" | "training";
  title: string;
  clientId: string;
  clientName: string;
  createdAt: string;
};

type DraftPlanRow = {
  id: string;
  title: string;
  createdAt: string;
  client_service_assignments: { clients: { id: string; name: string } | null } | null;
};

export async function getDraftPlans(providerId: string): Promise<DraftPlan[]> {
  const supabase = await createClient();
  const columns = `id, title, createdAt:created_at,
    client_service_assignments!inner ( provider_id, clients ( id, name ) )`;

  const [nutrition, training] = await Promise.all([
    supabase
      .from("nutrition_plans")
      .select(columns)
      .is("published_at", null)
      .eq("status", "active")
      .eq("client_service_assignments.provider_id", providerId)
      .returns<DraftPlanRow[]>(),
    supabase
      .from("training_plans")
      .select(columns)
      .is("published_at", null)
      .is("source_plan_id", null)
      .eq("client_service_assignments.provider_id", providerId)
      .returns<DraftPlanRow[]>(),
  ]);

  if (nutrition.error) throw nutrition.error;
  if (training.error) throw training.error;

  const toDraft = (kind: DraftPlan["kind"]) => (row: DraftPlanRow): DraftPlan[] => {
    const client = row.client_service_assignments?.clients;
    return client
      ? [{ id: row.id, kind, title: row.title, clientId: client.id, clientName: client.name, createdAt: row.createdAt }]
      : [];
  };

  // Oldest first: the longer a plan waits, the more it needs a nudge.
  return [
    ...(nutrition.data ?? []).flatMap(toDraft("nutrition")),
    ...(training.data ?? []).flatMap(toDraft("training")),
  ].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
