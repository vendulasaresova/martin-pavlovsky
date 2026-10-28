import { createClient } from "@/lib/supabase/server";
import { getClientAnamnesis, getClientGoalHistory } from "@/lib/db/queries/anamnesis";
import { getClientInbodyMeasurements } from "@/lib/db/queries/inbody";
import { getClientMeasurements } from "@/lib/db/queries/measurements";

export async function listClientsForProvider(providerId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("clients")
    .select(
      `id, name, email, phone,
       assignments:client_service_assignments (
         id, status,
         serviceType:service_types ( name )
       )`
    )
    .eq("provider_id", providerId)
    .order("name")
    .returns<
      {
        id: string;
        name: string;
        email: string;
        phone: string | null;
        assignments: {
          id: string;
          status: "active" | "paused" | "ended";
          serviceType: { name: string } | null;
        }[];
      }[]
    >();

  if (error) throw error;

  return (data ?? []).map((client) => ({
    id: client.id,
    name: client.name,
    email: client.email,
    phone: client.phone,
    assignments: client.assignments.map((assignment) => ({
      clientId: client.id,
      id: assignment.id,
      status: assignment.status,
      serviceName: assignment.serviceType?.name ?? "",
    })),
  }));
}

export async function getClientWithAssignments(
  clientId: string,
  providerId: string
) {
  const supabase = await createClient();

  const { data: client } = await supabase
    .from("clients")
    .select("id, name, email, phone, notes, authUserId:auth_user_id, invitedAt:invited_at, salutation")
    .eq("id", clientId)
    .maybeSingle();

  if (!client) return null;

  // Scoped to the requesting provider. A client can legitimately have zero
  // assignments (services are added as a separate step after creation), so
  // an empty result here is not a "not found" — only a missing `client` row
  // above is.
  const { data: assignmentRows, error } = await supabase
    .from("client_service_assignments")
    .select(
      `id,
       serviceTypeId:service_type_id,
       modeOverride:mode_override,
       priceCents:price_cents,
       units,
       validUntil:valid_until,
       currency, status,
       careNotes:care_notes,
       paidAt:paid_at,
       serviceType:service_types ( name, category, defaultMode:default_mode )`
    )
    .eq("client_id", clientId)
    .eq("provider_id", providerId)
    .returns<
      {
        id: string;
        serviceTypeId: string;
        modeOverride: string | null;
        priceCents: number | null;
        units: number | null;
        validUntil: string | null;
        currency: string;
        status: string;
        careNotes: string | null;
        paidAt: string | null;
        serviceType: { name: string; category: string; defaultMode: string } | null;
      }[]
    >();

  if (error) throw error;

  const assignments = (assignmentRows ?? [])
    .map((assignment) => ({
      id: assignment.id,
      serviceTypeId: assignment.serviceTypeId,
      serviceName: assignment.serviceType?.name ?? "",
      serviceCategory: assignment.serviceType?.category ?? "",
      defaultMode: assignment.serviceType?.defaultMode ?? "cyclic",
      modeOverride: assignment.modeOverride,
      priceCents: assignment.priceCents,
      units: assignment.units,
      validUntil: assignment.validUntil,
      currency: assignment.currency,
      status: assignment.status,
      careNotes: assignment.careNotes,
      paidAt: assignment.paidAt,
    }))
    .sort((a, b) => a.serviceName.localeCompare(b.serviceName, "cs"));

  return { client, assignments };
}

// GDPR data-portability export (Article 20) — every table that holds
// personal data about this one client, gathered into a single plain object
// for the admin's "Stáhnout data (JSON)" action
// (src/app/admin/clients/[id]/export/route.ts). Deliberately independent of
// getClientWithAssignments above: that one is shaped for the client detail
// page's own rendering needs (service-type joins flattened, no plan/payment
// detail), this one is shaped for completeness.
export async function getClientDataExport(clientId: string, providerId: string) {
  const supabase = await createClient();

  const { data: client, error: clientError } = await supabase
    .from("clients")
    .select("id, name, email, phone, notes, authUserId:auth_user_id, createdAt:created_at")
    .eq("id", clientId)
    .eq("provider_id", providerId)
    .maybeSingle();

  if (clientError) throw clientError;
  if (!client) return null;

  const [
    anamnesis,
    goalHistory,
    measurements,
    inbodyMeasurements,
    assignmentsResult,
    eventsResult,
    lectureRegistrationsResult,
  ] = await Promise.all([
    getClientAnamnesis(clientId),
    getClientGoalHistory(clientId),
    getClientMeasurements(clientId),
    getClientInbodyMeasurements(clientId),
    supabase
      .from("client_service_assignments")
      .select(
        `id, modeOverride:mode_override, priceCents:price_cents, currency,
         status, careNotes:care_notes, paidAt:paid_at, createdAt:created_at,
         serviceType:service_types ( name, category ),
         payments ( id, amountCents:amount_cents, currency, status,
           isMock:is_mock, paidAt:paid_at, createdAt:created_at ),
         nutritionPlans:nutrition_plans (
           id, title, subtitle, dailyKcal:daily_kcal, proteinG:protein_g,
           carbG:carb_g, fatG:fat_g, createdAt:created_at,
           macroHistory:nutrition_plan_macro_history (
             id, title, subtitle, dailyKcal:daily_kcal, proteinG:protein_g,
             carbG:carb_g, fatG:fat_g, createdAt:created_at
           ),
           mealTargets:nutrition_plan_meal_targets (
             id, mealType:meal_type, pctOfDaily:pct_of_daily,
             requiredScore:required_score, sortOrder:sort_order,
             foodItems:nutrition_plan_food_items (
               id, score, portionNote:portion_note, grams,
               energyKcal:energy_kcal, sortOrder:sort_order,
               food:nutrition_foods ( name, macro )
             )
           )
         ),
         trainingPlans:training_plans (
           id, title, notes, sortOrder:sort_order, createdAt:created_at,
           days:training_plan_days (
             id, name, sortOrder:sort_order,
             exercises:training_plan_exercises (
               id, name, notes, sortOrder:sort_order,
               sets:training_plan_sets (
                 id, label, targetReps:target_reps,
                 targetWeightKg:target_weight_kg, sortOrder:sort_order
               )
             )
           )
         )`
      )
      .eq("client_id", clientId)
      .eq("provider_id", providerId),
    supabase
      .from("calendar_events")
      .select(
        `id, startsAt:starts_at, endsAt:ends_at, status, notes,
         serviceType:service_types ( name )`
      )
      .eq("client_id", clientId)
      .order("starts_at", { ascending: true }),
    supabase
      .from("lecture_registrations")
      .select(`id, createdAt:created_at, lecture:lectures ( title, type, startsAt:starts_at )`)
      .eq("client_id", clientId),
  ]);

  if (assignmentsResult.error) throw assignmentsResult.error;
  if (eventsResult.error) throw eventsResult.error;
  if (lectureRegistrationsResult.error) throw lectureRegistrationsResult.error;

  return {
    exportedAt: new Date().toISOString(),
    client,
    anamnesis,
    goalHistory,
    measurements,
    inbodyMeasurements,
    assignments: assignmentsResult.data ?? [],
    // Consultations are calendar_events (service category "vyziva") now,
    // not a separate log — already included here, notes and all.
    calendarEvents: eventsResult.data ?? [],
    lectureRegistrations: lectureRegistrationsResult.data ?? [],
  };
}
