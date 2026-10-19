"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { IntakeAnswers } from "@/components/client/intake-wizard";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import {
  readInbodyReportFile,
  removeInbodyReportBestEffort,
  uploadInbodyReport,
} from "@/lib/db/mutations/inbody-reports";
import {
  insertInbodyMeasurement,
  insertMeasurement,
  parseInbodyMeasurementInput,
  parseMeasurementInput,
} from "@/lib/db/mutations/measurements";
import { insertClientNotification } from "@/lib/db/mutations/notifications";
import { mergedBilkovinyTier, mergedSacharidyTier } from "@/lib/nutrition-autofill";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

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

  // Fetched before the upsert so a goal change can be told apart from every
  // other field in the wizard changing — see client_goal_history in
  // schema.ts. `existing` is null on the client's very first submission,
  // which is an initial value, not a "change," so nothing gets logged then.
  const { data: existing } = await supabase
    .from("client_anamnesis")
    .select("primaryGoal:primary_goal, targetWeightKg:target_weight_kg")
    .eq("client_id", client.id)
    .maybeSingle<{ primaryGoal: string | null; targetWeightKg: number | null }>();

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
      desired_meal_types: answers.desiredMealTypes,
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

  if (
    existing &&
    (existing.primaryGoal !== answers.primaryGoal ||
      existing.targetWeightKg !== answers.targetWeightKg)
  ) {
    await supabase.from("client_goal_history").insert({
      client_id: client.id,
      primary_goal: existing.primaryGoal,
      target_weight_kg: existing.targetWeightKg,
      changed_by: "client",
    });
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

  // A historical "vyplnil(a) jsi dotazník" entry — only on the very first
  // submission (existing === null here), not on every later edit of the
  // same anamnesis.
  if (!existing) {
    await insertClientNotification(supabase, client.id, "intake_completed");
  }

  // No redirect here — this runs from the notification-center drawer, which
  // can be opened from any /client/* page, not just the overview. The
  // caller (IntakeWizard) closes the drawer itself and calls router.refresh()
  // to pick up the now-dismissed notification without a full navigation.
  revalidatePath("/client");
  revalidatePath(`/admin/clients/${client.id}`);
  revalidatePath(`/admin/clients/${client.id}/anamneza`);
}

// Called the moment the notification sheet opens (see NotificationCenter) —
// clears the unread dot, same as opening Instagram's notification tab.
// Never deletes rows, just stamps read_at, so the history stays intact.
export async function markNotificationsRead() {
  const client = await getCurrentClient();
  const supabase = await createClient();

  await supabase
    .from("client_notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("client_id", client.id)
    .is("read_at", null);

  revalidatePath("/client", "layout");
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
  message?: string;
}) {
  const supabase = await createClient();

  const { error } = await supabase.rpc("create_client_booking_for_service", {
    p_service_type_id: input.serviceTypeId,
    p_starts_at: input.startsAtISO,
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

  const input = parseMeasurementInput(formData);
  if (!input) {
    redirect(
      `/client/mereni?error=${encodeURIComponent("Vyplňte datum a hmotnost.")}`
    );
  }

  const { error } = await insertMeasurement(supabase, client.id, input);
  if (error) {
    redirect(
      `/client/mereni?error=${encodeURIComponent("Měření se nepodařilo uložit.")}`
    );
  }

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

// The client's own "u mě je to jinak" note on one food item (see
// nutritionPlanFoodItems.clientPortionNote in schema.ts) — e.g. the
// trainer's plan says "3 plátky šunky" assuming a 20g slice, but the
// client's own brand runs thinner, so 5 of theirs match the same target.
// Writes only client_portion_note, never grams/energyKcal/portionNote —
// same column-scoped trust boundary as updateMyTrainingScheduleNote (RLS's
// nutrition_plan_food_items_update_client grants row-level UPDATE, this is
// the app-level half that keeps it to the one column). Empty string clears
// it back to the trainer's own computed portionNote (see
// MealFoodsAccordion, which shows this OR that, never both).
export async function updateMyClientPortionNote(
  assignmentId: string,
  foodItemId: string,
  note: string
) {
  const client = await getCurrentClient();
  const supabase = await createClient();

  const { error } = await supabase
    .from("nutrition_plan_food_items")
    .update({ client_portion_note: note.trim() || null })
    .eq("id", foodItemId);

  if (error) {
    return { ok: false as const, error: "Poznámku se nepodařilo uložit." };
  }

  revalidatePath("/client", "layout");
  revalidatePath(`/admin/clients/${client.id}/nutrition-plan/${assignmentId}`);
  return { ok: true as const };
}

// The client's own "I'm using this today" pick on a meal food row — see
// nutritionPlanFoodItems.selectedByClient in schema.ts. Same trust-boundary
// shape as updateMyClientPortionNote just above (RLS grants row-level
// UPDATE via nutrition_plan_food_items_update_client, this action is what
// keeps the write to this one column).
export async function toggleMealFoodItemSelection(
  assignmentId: string,
  foodItemId: string,
  selected: boolean
) {
  const client = await getCurrentClient();
  const supabase = await createClient();

  const { error } = await supabase
    .from("nutrition_plan_food_items")
    .update({ selected_by_client: selected })
    .eq("id", foodItemId);

  if (error) {
    return { ok: false as const, error: "Výběr se nepodařilo uložit." };
  }

  revalidatePath("/client", "layout");
  revalidatePath(`/admin/clients/${client.id}/nutrition-plan/${assignmentId}`);
  return { ok: true as const };
}

// Same tier derivation as MealFoodsAccordion's own tierFor
// (meal-foods-table.tsx) — duplicated rather than imported since that one
// works off the already-loaded `foods` catalog, while this runs server-side
// against a fresh per-100g lookup. Snapshotted into the favorite so its
// badge stays correct later even if the catalog's per-100g values change.
function tierForSnapshot(item: {
  score: number | null;
  food: {
    macro: string;
    name: string;
    energyKcalPer100g: number | null;
    carbGPer100g: number | null;
    proteinGPer100g: number | null;
  } | null;
}): number | "D" | null {
  if (item.score != null) return item.score === 0 ? "D" : item.score;
  const food = item.food;
  if (!food || food.macro === "Tuky" || food.energyKcalPer100g == null) return null;
  if (food.macro === "Sacharidy" && food.carbGPer100g != null) {
    return mergedSacharidyTier(
      {
        name: food.name,
        energyKcalPer100g: food.energyKcalPer100g,
        carbGPer100g: food.carbGPer100g,
      },
      null
    );
  }
  if (food.macro === "Bílkoviny" && food.proteinGPer100g != null) {
    return mergedBilkovinyTier(
      {
        name: food.name,
        energyKcalPer100g: food.energyKcalPer100g,
        proteinGPer100g: food.proteinGPer100g,
      },
      null
    );
  }
  return null;
}

// Snapshots the client's currently selectedByClient rows for one meal into
// a reusable "oblíbená kombinace" — see clientNutritionFavorites in
// schema.ts for why this is a jsonb snapshot, not live FKs. Scoped by
// assignmentId/mealType (not mealTargetId) so it survives a "+ Nový plán"
// reset.
export async function saveFavoriteCombo(
  assignmentId: string,
  mealTargetId: string,
  mealType: string,
  name: string,
  note: string
) {
  await getCurrentClient();
  const supabase = await createClient();

  const trimmedName = name.trim();
  if (!trimmedName) {
    return { ok: false as const, error: "Zadej prosím název." };
  }

  const { data: items, error: itemsError } = await supabase
    .from("nutrition_plan_food_items")
    .select(
      `foodId:food_id, grams, energyKcal:energy_kcal, score,
       food:nutrition_foods ( macro, name, energyKcalPer100g:energy_kcal_per_100g,
         carbGPer100g:carb_g_per_100g, proteinGPer100g:protein_g_per_100g )`
    )
    .eq("meal_target_id", mealTargetId)
    .eq("selected_by_client", true)
    .returns<
      {
        foodId: string;
        grams: number;
        energyKcal: number;
        score: number | null;
        food: {
          macro: string;
          name: string;
          energyKcalPer100g: number | null;
          carbGPer100g: number | null;
          proteinGPer100g: number | null;
        } | null;
      }[]
    >();

  if (itemsError) {
    return { ok: false as const, error: "Kombinaci se nepodařilo uložit." };
  }
  if (!items || items.length === 0) {
    return { ok: false as const, error: "Nejdřív vyber aspoň jednu surovinu." };
  }

  const snapshot = items.map((item) => ({
    foodId: item.foodId,
    name: item.food?.name ?? "",
    macro: item.food?.macro ?? "",
    grams: item.grams,
    energyKcal: item.energyKcal,
    tier: tierForSnapshot(item),
  }));

  const { error: insertError } = await supabase.from("client_nutrition_favorites").insert({
    assignment_id: assignmentId,
    meal_type: mealType,
    name: trimmedName,
    note: note.trim() || null,
    items: snapshot,
  });

  if (insertError) {
    return { ok: false as const, error: "Kombinaci se nepodařilo uložit." };
  }

  revalidatePath("/client", "layout");
  return { ok: true as const };
}

// Re-selects the exact rows a saved favorite combo references (matched by
// foodId against the meal's CURRENT food items, since the favorite is a
// point-in-time snapshot — see saveFavoriteCombo) and clears everything
// else in that meal. Snapshot entries whose foodId no longer has a
// matching row (catalog/plan changed since saving) are silently skipped —
// missingCount tells the caller how many so it can say so.
export async function applyFavoriteCombo(
  assignmentId: string,
  mealTargetId: string,
  favoriteId: string
) {
  await getCurrentClient();
  const supabase = await createClient();

  const { data: favorite, error: favoriteError } = await supabase
    .from("client_nutrition_favorites")
    .select("items")
    .eq("id", favoriteId)
    .maybeSingle<{ items: { foodId: string }[] }>();

  if (favoriteError || !favorite) {
    return { ok: false as const, error: "Kombinaci se nepodařilo najít." };
  }

  const wantedFoodIds = new Set(favorite.items.map((item) => item.foodId));

  const { data: currentItems, error: currentError } = await supabase
    .from("nutrition_plan_food_items")
    .select("id, foodId:food_id")
    .eq("meal_target_id", mealTargetId)
    .returns<{ id: string; foodId: string }[]>();

  if (currentError || !currentItems) {
    return { ok: false as const, error: "Kombinaci se nepodařilo použít." };
  }

  const idsToSelect = currentItems
    .filter((item) => wantedFoodIds.has(item.foodId))
    .map((item) => item.id);
  const idsToDeselect = currentItems
    .filter((item) => !wantedFoodIds.has(item.foodId))
    .map((item) => item.id);

  const [selectResult, deselectResult] = await Promise.all([
    idsToSelect.length
      ? supabase
          .from("nutrition_plan_food_items")
          .update({ selected_by_client: true })
          .in("id", idsToSelect)
      : Promise.resolve({ error: null }),
    idsToDeselect.length
      ? supabase
          .from("nutrition_plan_food_items")
          .update({ selected_by_client: false })
          .in("id", idsToDeselect)
      : Promise.resolve({ error: null }),
  ]);

  if (selectResult.error || deselectResult.error) {
    return { ok: false as const, error: "Kombinaci se nepodařilo použít." };
  }

  revalidatePath("/client", "layout");
  return {
    ok: true as const,
    appliedCount: idsToSelect.length,
    missingCount: wantedFoodIds.size - idsToSelect.length,
  };
}

export async function deleteFavoriteCombo(favoriteId: string) {
  await getCurrentClient();
  const supabase = await createClient();

  const { error } = await supabase
    .from("client_nutrition_favorites")
    .delete()
    .eq("id", favoriteId);

  if (error) {
    return { ok: false as const, error: "Kombinaci se nepodařilo smazat." };
  }

  revalidatePath("/client", "layout");
  return { ok: true as const };
}

export async function addMyInbodyMeasurement(formData: FormData) {
  const client = await getCurrentClient();
  const supabase = await createClient();

  const input = parseInbodyMeasurementInput(formData);
  if (!input) {
    redirect(
      `/client/mereni?error=${encodeURIComponent(
        "Vyplňte datum a všechny hodnoty InBody měření."
      )}`
    );
  }

  const report = readInbodyReportFile(formData);
  if (report.error) {
    redirect(`/client/mereni?error=${encodeURIComponent(report.error)}`);
  }
  let reportPath: string | null = null;
  if (report.file) {
    try {
      reportPath = await uploadInbodyReport(supabase, client.id, report.file);
    } catch (uploadError) {
      console.error("InBody report upload failed:", uploadError);
      redirect(
        `/client/mereni?error=${encodeURIComponent("Protokol se nepodařilo nahrát.")}`
      );
    }
  }

  const { error } = await insertInbodyMeasurement(supabase, client.id, input, reportPath);
  if (error) {
    await removeInbodyReportBestEffort(supabase, reportPath);
    redirect(
      `/client/mereni?error=${encodeURIComponent(
        "InBody měření se nepodařilo uložit."
      )}`
    );
  }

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
  revalidatePath(`/prednasky/${lectureId}`);
  return { ok: true as const };
}

// Mirrors startPayment/confirmMockPayment (client/platby/actions.ts) for a
// lecture registration instead of a service assignment — same split
// between "client requests" (create_lecture_payment snapshots the price
// server-side) and "client confirms" (confirm_mock_lecture_payment, the
// mock stand-in for a real Stripe webhook). See the migration alongside
// 0026_payments.sql for both RPCs.
export async function payForLectureRegistration(lectureId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("create_lecture_payment", {
    p_lecture_id: lectureId,
  });

  if (error) {
    return {
      ok: false as const,
      error: "Platbu se nepodařilo založit. Zkus to prosím znovu.",
    };
  }

  return { ok: true as const, paymentId: data as string };
}

export async function confirmMockLecturePayment(
  lectureId: string,
  paymentId: string
) {
  const supabase = await createClient();

  const { error } = await supabase.rpc("confirm_mock_lecture_payment", {
    p_payment_id: paymentId,
  });

  if (error) {
    return {
      ok: false as const,
      error: "Platbu se nepodařilo potvrdit. Zkus to prosím znovu.",
    };
  }

  revalidatePath(`/prednasky/${lectureId}`);
  revalidatePath("/client/prednasky");
  revalidatePath("/client");
  return { ok: true as const };
}

// Same "fresh random key, never the original filename" approach as the
// admin lecture-photo upload (src/app/admin/lectures/actions.ts) — keyed
// under "<clientId>/..." because, unlike lecture photos (every provider can
// write any lecture's), the client-avatars storage policies only let a
// client write/delete inside their own folder (see 0074 migration).
async function uploadAvatar(supabase: SupabaseServerClient, clientId: string, file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${clientId}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from("client-avatars")
    .upload(path, file, { contentType: file.type });
  if (error) throw error;

  const { data } = supabase.storage.from("client-avatars").getPublicUrl(path);
  return data.publicUrl;
}

// A storage hiccup here should never block the profile save from succeeding
// — an orphaned object is a harmless cost, a failed save because Storage
// was briefly unavailable would be a much worse regression.
async function deleteAvatarBestEffort(supabase: SupabaseServerClient, avatarUrl: string | null) {
  if (!avatarUrl) return;
  const path = avatarUrl.split("/object/public/client-avatars/")[1];
  if (!path) return;
  try {
    await supabase.storage.from("client-avatars").remove([path]);
  } catch (error) {
    console.error("Failed to delete old avatar:", error);
  }
}

// The client's own self-service edit (name/phone/avatar) — relies on the
// clients_update_own RLS policy (0074 migration). Row-level only, so this
// function is the actual boundary on which columns can change: email stays
// provider-managed (it's also the login identity) and nothing else on the
// clients row is ever touched here.
export async function updateMyProfile(formData: FormData) {
  const client = await getCurrentClient();
  const supabase = await createClient();

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim() || null;

  if (!name) {
    redirect(`/client/profil?error=${encodeURIComponent("Vyplňte jméno.")}`);
  }

  let avatarUrl = client.avatarUrl;
  const photo = formData.get("avatar");
  if (photo instanceof File && photo.size > 0) {
    const newAvatarUrl = await uploadAvatar(supabase, client.id, photo);
    await deleteAvatarBestEffort(supabase, client.avatarUrl);
    avatarUrl = newAvatarUrl;
  }

  const { error } = await supabase
    .from("clients")
    .update({ name, phone, avatar_url: avatarUrl })
    .eq("id", client.id);

  if (error) {
    redirect(
      `/client/profil?error=${encodeURIComponent("Profil se nepodařilo uložit.")}`
    );
  }

  // The header's AvatarMenu (client/layout.tsx) shows name/avatar on every
  // /client/* page, not just profil — the whole zone needs the fresh row.
  revalidatePath("/client", "layout");
}
