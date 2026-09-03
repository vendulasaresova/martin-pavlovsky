"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { IntakeAnswers } from "@/components/client/intake-wizard";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function setClientPassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");

  if (password.length < 8) {
    redirect(
      `/client/set-password?error=${encodeURIComponent(
        "Heslo musí mít aspoň 8 znaků."
      )}`
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    redirect(
      `/client/set-password?error=${encodeURIComponent(
        "Heslo se nepodařilo uložit."
      )}`
    );
  }

  redirect("/client");
}

// The client's own "Něco o mě" wizard (opened from the notification-center
// drawer, see components/client/notification-center.tsx) — writes to the
// same client_anamnesis row the provider's /admin/clients/[id]/anamneza
// form uses (see schema.ts), just via the client_anamnesis_*_client RLS
// policies instead of the provider ones. Never touches admin_notes, which
// stays provider-private regardless of who last saved the row.
export async function submitMyAnamnesis(answers: IntakeAnswers) {
  const client = await getCurrentClient();
  const supabase = await createClient();

  const { error } = await supabase.from("client_anamnesis").upsert(
    {
      client_id: client.id,
      sex: answers.sex,
      birth_date: answers.birthDate,
      height_cm: answers.heightCm,
      current_weight_kg: answers.currentWeightKg,
      waist_cm: answers.waistCm,
      hip_cm: answers.hipCm,
      primary_goal: answers.primaryGoal,
      target_weight_kg: answers.targetWeightKg,
      secondary_goals: answers.secondaryGoals,
      health_issues: answers.healthIssues,
      health_issues_other: answers.healthIssuesOther,
      medications: answers.medications,
      supplements: answers.supplements,
      supplements_monthly_cost_czk: answers.supplementsMonthlyCostCzk,
      family_history_exists: answers.familyHistoryExists,
      family_history_types: answers.familyHistoryTypes,
      family_history_detail: answers.familyHistoryDetail,
      allergies: answers.allergies,
      intolerances: answers.intolerances,
      diet_direction: answers.dietDirection,
      diet_direction_other: answers.dietDirectionOther,
      past_diets: answers.pastDiets,
      past_diets_experience: answers.pastDietsExperience,
      work_type: answers.workType,
      shift_work: answers.shiftWork,
      sleep_time: answers.sleepTime,
      wake_time: answers.wakeTime,
      sleep_quality: answers.sleepQuality,
      exercise_frequency: answers.exerciseFrequency,
      sports: answers.sports,
      training_frequency_per_week: answers.trainingFrequencyPerWeek,
      meal_regularity: answers.mealRegularity,
      meal_types_per_day: answers.mealTypesPerDay,
      where_eats: answers.whereEats,
      eating_out_frequency: answers.eatingOutFrequency,
      breakfast_description: answers.breakfastDescription,
      morning_snack_description: answers.morningSnackDescription,
      lunch_description: answers.lunchDescription,
      afternoon_snack_description: answers.afternoonSnackDescription,
      dinner_description: answers.dinnerDescription,
      second_dinner_description: answers.secondDinnerDescription,
      unwanted_foods: answers.unwantedFoods,
      fluid_intake_liters: answers.fluidIntakeLiters,
      coffee_type: answers.coffeeType,
      coffee_cups_per_day: answers.coffeeCupsPerDay,
      alcohol_frequency: answers.alcoholFrequency,
      smoking: answers.smoking,
      why_now: answers.whyNow,
      commitment_level: answers.commitmentLevel,
      found_via: answers.foundVia.join(", ") || null,
      additional_notes: answers.additionalNotes,
      submitted_by_client_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "client_id" }
  );

  if (error) {
    return { error: "Dotazník se nepodařilo uložit. Zkus to prosím znovu." };
  }

  // Seed the progress chart with a first data point — but only if the
  // client doesn't already have measurements (admin manages those from
  // then on, see client_measurements RLS: the client has no insert policy
  // there by design, so this one write goes through the admin client).
  if (answers.currentWeightKg) {
    const admin = createAdminClient();
    const { count } = await admin
      .from("client_measurements")
      .select("id", { count: "exact", head: true })
      .eq("client_id", client.id);

    if (!count) {
      await admin.from("client_measurements").insert({
        client_id: client.id,
        measured_at: new Date().toISOString().slice(0, 10),
        weight_kg: answers.currentWeightKg,
        note: "Ze vstupního dotazníku",
      });
    }
  }

  // No redirect here — this runs from the notification-center drawer, which
  // can be opened from any /client/* page, not just the overview. The
  // caller (IntakeWizard) closes the drawer itself and calls router.refresh()
  // to pick up the now-dismissed notification without a full navigation.
  revalidatePath("/client");
  revalidatePath(`/admin/clients/${client.id}`);
  revalidatePath(`/admin/clients/${client.id}/anamneza`);
}

// Client-zone self-booking — same availability as the public site's widget
// (get_public_available_slots()), but writes through
// create_client_booking_for_service() (see 0027 migration) instead of
// create_public_booking(): that function re-checks the slot against
// availability/conflicts server-side (so a stale slot picked in the UI or a
// race with another booking can't create an invalid or double-booked
// event), and books straight off the service_types catalog — reusing the
// client's existing assignment for that service if they have one, or
// creating one on the fly (price snapshotted from the catalog) if this is
// the first time they've booked it.
export async function createClientBooking(input: {
  serviceTypeId: string;
  startsAtISO: string;
  endsAtISO: string;
  message?: string;
}) {
  const supabase = await createClient();

  const { error } = await supabase.rpc("create_client_booking_for_service", {
    p_service_type_id: input.serviceTypeId,
    p_starts_at: input.startsAtISO,
    p_ends_at: input.endsAtISO,
    p_message: input.message || null,
  });

  if (error) {
    return {
      ok: false as const,
      error:
        error.message?.includes("no longer available") ||
        error.message?.includes("outside availability")
          ? "Tento termín už bohužel není volný. Zkus prosím jiný."
          : "Rezervaci se nepodařilo uložit. Zkus to prosím znovu.",
    };
  }

  revalidatePath("/client/terminy");
  revalidatePath("/client");
  return { ok: true as const };
}

// Client zone self-service logging — "+ Přidat měření" / "+ Přidat InBody
// měření" on /client/mereni. Mirrors admin/clients/actions.ts's
// addMeasurement/addInbodyMeasurement (same validation, same insert shape),
// just scoped to the current client's own session instead of taking a
// clientId + provider ownership check. Needs the
// client_measurements_insert_client / client_inbody_measurements_insert_client
// RLS policies (added alongside this) — those tables were previously
// provider-insert-only by design (see submitMyAnamnesis above), opened up on
// request so a client isn't dependent on the provider to log a reading.
export async function addMyMeasurement(formData: FormData) {
  const client = await getCurrentClient();
  const supabase = await createClient();

  const measuredAt = String(formData.get("measuredAt") ?? "");
  const weightKg = Number(formData.get("weightKg"));
  const note = String(formData.get("note") ?? "").trim() || null;

  if (!measuredAt || !Number.isFinite(weightKg) || weightKg <= 0) {
    redirect(
      `/client/mereni?error=${encodeURIComponent("Vyplňte datum a váhu.")}`
    );
  }

  await supabase.from("client_measurements").insert({
    client_id: client.id,
    measured_at: measuredAt,
    weight_kg: weightKg,
    note,
  });

  revalidatePath("/client/mereni");
  revalidatePath("/client");
  revalidatePath(`/admin/clients/${client.id}`);
}

// Writes only `note` — never trainingPlanId/timeOfDay, even though the
// client could theoretically reach this action for a date the admin already
// planned. Supabase's upsert only touches the columns actually present in
// the row object on conflict, so a plan the admin set for this date is left
// alone; this is the app-level half of the trust boundary schema.ts
// documents on clientTrainingSchedule (RLS alone can't be column-scoped).
export async function updateMyTrainingScheduleNote(
  date: string,
  formData: FormData
) {
  const client = await getCurrentClient();
  const supabase = await createClient();

  const note = String(formData.get("note") ?? "").trim() || null;

  const { error } = await supabase
    .from("client_training_schedule")
    .upsert({ client_id: client.id, date, note }, { onConflict: "client_id,date" });

  if (error) {
    redirect(
      `/client/trenink?error=${encodeURIComponent("Poznámku se nepodařilo uložit.")}`
    );
  }

  revalidatePath("/client", "layout");
  revalidatePath(`/admin/clients/${client.id}`);
}

export async function addMyInbodyMeasurement(formData: FormData) {
  const client = await getCurrentClient();
  const supabase = await createClient();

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
    redirect(
      `/client/mereni?error=${encodeURIComponent(
        "Vyplňte datum a všechny hodnoty InBody měření."
      )}`
    );
  }

  await supabase.from("client_inbody_measurements").insert({
    client_id: client.id,
    measured_at: measuredAt,
    weight_kg: weightKg,
    smm_kg: smmKg,
    fat_mass_kg: fatMassKg,
    body_fat_percent: bodyFatPercent,
    bmi,
    visceral_fat_level: visceralFatLevel,
    total_body_water_l: totalBodyWaterL,
    inbody_score: inbodyScore,
    note,
  });

  revalidatePath("/client/mereni");
  revalidatePath(`/admin/clients/${client.id}`);
}

// Client-zone one-click registration — the client's identity comes from
// current_client_id() inside register_for_lecture() (0035 migration), no
// name/email/phone needed unlike the public site's registerForLecturePublic
// (src/app/actions.ts), which has no session to resolve that from.
export async function registerForLecture(lectureId: string) {
  const supabase = await createClient();

  const { error } = await supabase.rpc("register_for_lecture", {
    p_lecture_id: lectureId,
  });

  if (error) {
    return {
      ok: false as const,
      error: error.message?.includes("already registered")
        ? "Na tuhle akci už jsi přihlášená/ý."
        : error.message?.includes("registration closed")
          ? "Registrace na tuhle akci už bohužel skončila."
          : "Registraci se nepodařilo uložit. Zkus to prosím znovu.",
    };
  }

  revalidatePath("/client");
  revalidatePath("/client/prednasky");
  return { ok: true as const };
}
