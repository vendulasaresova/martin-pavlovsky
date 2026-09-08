"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { createClient } from "@/lib/supabase/server";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

// RLS already restricts every training_plan_* row to the calling provider's
// own clients (see schema.ts) — the explicit provider_id check below is
// defense-in-depth on top of that, matching the pattern the rest of the
// admin actions use (e.g. assertOwnsClient in admin/clients/actions.ts), so
// a lookup that returns nothing here always means "doesn't exist or isn't
// yours" either way, the caller redirects.
async function getPlan(
  supabase: SupabaseServerClient,
  planId: string,
  providerId: string
) {
  const { data: plan } = await supabase
    .from("training_plans")
    .select("assignmentId:assignment_id")
    .eq("id", planId)
    .maybeSingle<{ assignmentId: string }>();

  if (!plan) return null;

  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("clientId:client_id")
    .eq("id", plan.assignmentId)
    .eq("provider_id", providerId)
    .maybeSingle<{ clientId: string }>();

  if (!assignment) return null;

  return { assignmentId: plan.assignmentId, clientId: assignment.clientId };
}

function revalidatePlan(clientId: string, planId: string) {
  revalidatePath(`/admin/clients/${clientId}/training-plans/${planId}`);
}

export async function updateTrainingPlanTitle(
  planId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const title = String(formData.get("title") ?? "").trim();
  if (!title) redirect(`/admin/clients/${plan.clientId}/training-plans/${planId}`);

  await supabase.from("training_plans").update({ title }).eq("id", planId);

  revalidatePlan(plan.clientId, planId);
}

// Short label ("Nohy", "Horní tělo") shown on the weekly schedule when this
// plan is the one assigned to a day (see WeeklyScheduleEditor).
export async function updateTrainingPlanFocus(
  planId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const focus = String(formData.get("focus") ?? "").trim() || null;

  await supabase.from("training_plans").update({ focus }).eq("id", planId);

  revalidatePlan(plan.clientId, planId);
  revalidatePath(`/admin/clients/${plan.clientId}`);
}

export async function deleteTrainingPlan(planId: string) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  await supabase.from("training_plans").delete().eq("id", planId);

  revalidatePath(`/admin/clients/${plan.clientId}`);
  redirect(`/admin/clients/${plan.clientId}`);
}

export async function addTrainingDay(planId: string, formData: FormData) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const name = String(formData.get("name") ?? "").trim();
  if (!name) redirect(`/admin/clients/${plan.clientId}/training-plans/${planId}`);

  const { count } = await supabase
    .from("training_plan_days")
    .select("id", { count: "exact", head: true })
    .eq("plan_id", planId);

  await supabase.from("training_plan_days").insert({
    plan_id: planId,
    assignment_id: plan.assignmentId,
    name,
    sort_order: count ?? 0,
  });

  revalidatePlan(plan.clientId, planId);
}

export async function deleteTrainingDay(planId: string, dayId: string) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  await supabase.from("training_plan_days").delete().eq("id", dayId);

  revalidatePlan(plan.clientId, planId);
}

export async function updateTrainingDayName(
  planId: string,
  dayId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const name = String(formData.get("name") ?? "").trim();
  if (!name) redirect(`/admin/clients/${plan.clientId}/training-plans/${planId}`);

  await supabase.from("training_plan_days").update({ name }).eq("id", dayId);

  revalidatePlan(plan.clientId, planId);
}

export async function addTrainingExercise(
  planId: string,
  dayId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const name = String(formData.get("name") ?? "").trim();
  if (!name) redirect(`/admin/clients/${plan.clientId}/training-plans/${planId}`);

  const { count } = await supabase
    .from("training_plan_exercises")
    .select("id", { count: "exact", head: true })
    .eq("day_id", dayId);

  await supabase.from("training_plan_exercises").insert({
    day_id: dayId,
    assignment_id: plan.assignmentId,
    name,
    sort_order: count ?? 0,
  });

  revalidatePlan(plan.clientId, planId);
}

export async function deleteTrainingExercise(
  planId: string,
  exerciseId: string
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  await supabase.from("training_plan_exercises").delete().eq("id", exerciseId);

  revalidatePlan(plan.clientId, planId);
}

export async function updateTrainingExercise(
  planId: string,
  exerciseId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const name = String(formData.get("name") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim() || null;
  if (!name) redirect(`/admin/clients/${plan.clientId}/training-plans/${planId}`);

  await supabase
    .from("training_plan_exercises")
    .update({ name, notes })
    .eq("id", exerciseId);

  revalidatePlan(plan.clientId, planId);
}

function parseOptionalWeight(raw: FormDataEntryValue | null) {
  const value = String(raw ?? "").trim();
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : null;
}

export async function addTrainingSet(
  planId: string,
  exerciseId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const label = String(formData.get("label") ?? "").trim();
  const targetReps = String(formData.get("targetReps") ?? "").trim();
  if (!label || !targetReps) {
    redirect(`/admin/clients/${plan.clientId}/training-plans/${planId}`);
  }
  const targetWeightKg = parseOptionalWeight(formData.get("targetWeightKg"));

  const { count } = await supabase
    .from("training_plan_sets")
    .select("id", { count: "exact", head: true })
    .eq("exercise_id", exerciseId);

  await supabase.from("training_plan_sets").insert({
    exercise_id: exerciseId,
    assignment_id: plan.assignmentId,
    label,
    target_reps: targetReps,
    target_weight_kg: targetWeightKg,
    sort_order: count ?? 0,
  });

  revalidatePlan(plan.clientId, planId);
}

export async function deleteTrainingSet(planId: string, setId: string) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  await supabase.from("training_plan_sets").delete().eq("id", setId);

  revalidatePlan(plan.clientId, planId);
}
