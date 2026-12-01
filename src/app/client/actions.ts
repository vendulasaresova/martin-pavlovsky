"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";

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
import { scheduleLectureEmails } from "@/lib/email/lecture";
import { paymentBlock } from "@/lib/email/payment-block";
import { sendEmail } from "@/lib/email/send";
import {
  bookingConfirmationEmail,
  orderConfirmationEmail,
  trainerBookingCancelledEmail,
  trainerIntakeSubmittedEmail,
  trainerNewBookingEmail,
  trainerNewOrderEmail,
} from "@/lib/email/templates";
import { buildOrderMessage, paymentQrDataUrl } from "@/lib/payment-qr";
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
    .select("primaryGoal:primary_goal, targetWeightKg:target_weight_kg, submittedAt:submitted_by_client_at")
    .eq("client_id", client.id)
    .maybeSingle<{ primaryGoal: string | null; targetWeightKg: number | null; submittedAt: string | null }>();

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
      sleep_issues: answers.sleepIssues,
      exercise_frequency: answers.exerciseFrequency,
      sports: answers.sports,
      training_frequency_per_week: answers.trainingFrequencyPerWeek,
      meal_regularity: answers.mealRegularity,
      meal_types_per_day: answers.mealTypesPerDay,
      where_eats: answers.whereEats.join(", ") || null,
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
    return { error: "Vstupní anamnézu se nepodařilo uložit. Zkus to prosím znovu." };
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
        note: "Ze vstupní anamnézy",
      });
    }
  }

  // A historical "vyplnil(a) jsi dotazník" entry — only on the very first
  // submission (existing === null here), not on every later edit of the
  // same anamnesis.
  if (!existing) {
    await insertClientNotification(supabase, client.id, "intake_completed");
  }

  // No redirect here: the caller (IntakeWizard on /client/anamneza)
  // navigates on itself and calls router.refresh() to pick up the
  // now-dismissed prompt.
  // Martin hears about the first real submission (drafts don't count), so
  // he can start on the plan.
  if (!existing?.submittedAt) {
    const notice = trainerIntakeSubmittedEmail({ clientName: client.name, clientId: client.id });
    after(() => sendEmail(notice));
  }

  revalidatePath("/client");
  revalidatePath(`/admin/clients/${client.id}`);
  revalidatePath(`/admin/clients/${client.id}/anamneza`);
}

// Fired in the background as the client moves through IntakeWizard's steps
// (and once more when it unmounts, e.g. the sheet gets closed) — same
// upsert as submitMyAnamnesis, minus everything that's only meaningful for
// a real, deliberate submission: it never touches submitted_by_client_at
// (so needsIntake/the notification dot stay exactly as they were — a draft
// isn't a finished questionnaire), and skips the goal-history log, the
// seed measurement and the "vyplnil(a) jsi dotazník" notification, all of
// which submitMyAnamnesis still owns. The client_anamnesis_*_client RLS
// policies' own comment already calls this out: "insert covers their very
// first save, update covers re-saving mid-wizard" — this is that second
// case. Best-effort: a failed autosave shouldn't interrupt filling out the
// rest of the form, so this never throws back to the caller.
export async function saveMyAnamnesisDraft(answers: IntakeAnswers) {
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
      sleep_issues: answers.sleepIssues,
      exercise_frequency: answers.exerciseFrequency,
      sports: answers.sports,
      training_frequency_per_week: answers.trainingFrequencyPerWeek,
      meal_regularity: answers.mealRegularity,
      meal_types_per_day: answers.mealTypesPerDay,
      where_eats: answers.whereEats.join(", ") || null,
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
      updated_at: new Date().toISOString(),
    },
    { onConflict: "client_id" }
  );

  return { ok: !error };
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
// p_payment_choice ('full' | 'deposit', create_client_booking_for_service —
// see 0084 migration): 'full' pays the whole price via QR to confirm,
// 'deposit' pays just the 200 Kč deposit via QR with the rest owed in cash
// at the session — same amount as the storno fee if cancelled late (see
// cancelMyBooking below), so "what's at risk" and "what confirms the
// booking" are the same number on purpose. Returns the QR to show right
// away when a payment is actually required (not when an already-paid
// balíček/assignment covers this booking outright — see the RPC).
export async function createClientBooking(input: {
  serviceTypeId: string;
  startsAtISO: string;
  message?: string;
  paymentChoice: "full" | "deposit";
}) {
  const client = await getCurrentClient();
  const supabase = await createClient();

  const { data: eventId, error } = await supabase.rpc("create_client_booking_for_service", {
    p_service_type_id: input.serviceTypeId,
    p_starts_at: input.startsAtISO,
    p_message: input.message || null,
    p_payment_choice: input.paymentChoice,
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

  const { data: event } = await supabase
    .from("calendar_events")
    .select("depositAmountCents:deposit_amount_cents, serviceType:service_types(name)")
    .eq("id", eventId)
    .maybeSingle<{ depositAmountCents: number | null; serviceType: { name: string } | null }>();

  const serviceName = event?.serviceType?.name ?? "Rezervace";
  const startsAt = new Date(input.startsAtISO);
  const amountCents = event?.depositAmountCents ?? null;
  const paymentMessage = buildOrderMessage({ email: client.email, subject: serviceName });
  const qrDataUrl =
    amountCents === null ? null : await paymentQrDataUrl({ amountCents, message: paymentMessage });

  // Confirmation to the client, a heads-up to Martin.
  after(async () => {
    await sendEmail(
      bookingConfirmationEmail({
        to: client.email,
        salutation: client.salutation,
        serviceName,
        startsAt,
        payment: amountCents === null || !qrDataUrl ? null : await paymentBlock(amountCents, paymentMessage, qrDataUrl),
        inZone: true,
      })
    );
    await sendEmail(
      trainerNewBookingEmail({
        serviceName,
        startsAt,
        amountCents,
        client: { name: client.name, email: client.email, phone: client.phone },
        clientId: client.id,
        message: input.message?.trim() || null,
        source: "zone",
      })
    );
  });

  // Already covered by a paid assignment/balíček: nothing to pay, no QR.
  return { ok: true as const, qrDataUrl };
}

// Self-service "objednat balíček/plán" — a client requesting a multi-session
// package (osobni-trenink/kontrolni-konzultace × units, priced from
// PACKAGE_CATALOG) or a cyclic plan (výživový/tréninkový plán — no calendar
// slot of its own) without waiting for the provider to add it in the admin
// first, same as createClientBooking already lets them do for a single
// session. Writes through order_client_package() (0085 migration) rather
// than inserting client_service_assignments directly — that table has no
// client-insert RLS policy on purpose (an INSERT a client could reach
// directly would let them set their own price_cents/paid_at, unlike an
// UPDATE scoped to a row they already own), so the RPC is what prices this
// from a trusted source instead of trusting its caller. Always returns a
// QR — unlike a booking, there's no "already covered" case here, since this
// is what creates/finds the very assignment such coverage would come from.
export async function orderPackageOrPlan(input: {
  serviceTypeId: string;
  units: number | null;
}) {
  const client = await getCurrentClient();
  const supabase = await createClient();

  const { data: assignmentId, error } = await supabase.rpc("order_client_package", {
    p_service_type_id: input.serviceTypeId,
    p_units: input.units,
  });

  if (error) {
    return {
      ok: false as const,
      error: "Objednávku se nepodařilo vytvořit. Zkus to prosím znovu.",
    };
  }

  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("priceCents:price_cents, currency, serviceType:service_types(name)")
    .eq("id", assignmentId)
    .maybeSingle<{
      priceCents: number | null;
      currency: string;
      serviceType: { name: string } | null;
    }>();

  if (!assignment || assignment.priceCents === null) {
    return { ok: false as const, error: "Objednávku se nepodařilo vytvořit. Zkus to prosím znovu." };
  }

  revalidatePath("/client/platby");
  revalidatePath("/client");

  const serviceName = input.units
    ? `${assignment.serviceType?.name ?? "Služba"}, balíček ${input.units}×`
    : (assignment.serviceType?.name ?? "Objednávka");
  const paymentMessage = buildOrderMessage({ email: client.email, subject: serviceName });
  const amountCents = assignment.priceCents;
  const qrDataUrl = await paymentQrDataUrl({ amountCents, message: paymentMessage });

  after(async () => {
    await sendEmail(
      orderConfirmationEmail({
        to: client.email,
        salutation: client.salutation,
        serviceName,
        startsAt: null,
        payment: await paymentBlock(amountCents, paymentMessage, qrDataUrl),
      })
    );
    await sendEmail(
      trainerNewOrderEmail({
        serviceName,
        amountCents,
        startsAt: null,
        client: { name: client.name, email: client.email, phone: client.phone },
      })
    );
  });

  return { ok: true as const, qrDataUrl };
}

// Cancelling, not a full reschedule flow (that's a later step) — a client
// who books the wrong slot shouldn't have to message/call to undo it.
// Only their own, still-upcoming, not-already-cancelled booking (checked
// here; events_update_client, schema.ts, only grants the row-level UPDATE,
// same column-scoped trust boundary as the rest of this file — this action
// is what keeps the write to status: 'cancelled' alone).
// Storno fee is the same 200 Kč as the deposit (createClientBooking above)
// — cancelling ≥24h ahead refunds whatever was actually paid in full,
// <24h keeps 200 Kč of it. One formula covers both the "paid in full" and
// "paid just the deposit" cases, never below 0:
//   refund = amountPaid − (late ? 20000 : 0)
// amountPaid is 0 if the deposit was never actually confirmed (paidAt
// null) — nothing to refund either way then, whatever the timing.
const STORNO_FEE_CENTS = 20000;
const LATE_CANCELLATION_HOURS = 24;

export async function cancelMyBooking(eventId: string) {
  const client = await getCurrentClient();
  const supabase = await createClient();

  const { data: event } = await supabase
    .from("calendar_events")
    .select(
      "clientId:client_id, startsAt:starts_at, status, paidAt:paid_at, depositAmountCents:deposit_amount_cents, serviceType:service_types(name)"
    )
    .eq("id", eventId)
    .maybeSingle<{
      clientId: string | null;
      startsAt: string;
      status: string;
      paidAt: string | null;
      depositAmountCents: number | null;
      serviceType: { name: string } | null;
    }>();

  if (!event || event.clientId !== client.id) {
    return { ok: false as const, error: "Termín se nepodařilo najít." };
  }
  if (event.status === "cancelled") {
    return { ok: false as const, error: "Tenhle termín už je zrušený." };
  }
  const startsAtMs = new Date(event.startsAt).getTime();
  if (startsAtMs <= Date.now()) {
    return { ok: false as const, error: "Proběhlý termín už zrušit nejde." };
  }

  const isLate = startsAtMs - Date.now() < LATE_CANCELLATION_HOURS * 60 * 60 * 1000;
  const amountPaid = event.paidAt ? (event.depositAmountCents ?? 0) : 0;
  const refundCents = Math.max(amountPaid - (isLate ? STORNO_FEE_CENTS : 0), 0);

  const { error } = await supabase
    .from("calendar_events")
    .update({
      status: "cancelled",
      refund_cents: refundCents > 0 ? refundCents : null,
    })
    .eq("id", eventId);

  if (error) {
    return { ok: false as const, error: "Termín se nepodařilo zrušit. Zkus to prosím znovu." };
  }

  const notice = trainerBookingCancelledEmail({
    serviceName: event.serviceType?.name ?? "Termín",
    startsAt: new Date(event.startsAt),
    clientName: client.name,
    clientId: client.id,
    refundCents,
  });
  after(() => sendEmail(notice));

  revalidatePath("/client/terminy");
  revalidatePath("/client");
  revalidatePath("/admin", "layout");
  return { ok: true as const, refundCents, isLate };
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

// The client's own "u mě je to jinak" note on one food item (see
// nutritionPlanFoodItems.clientPortionNote in schema.ts) — e.g. the
// trainer's plan says "3 plátky šunky" assuming a 20g slice, but the
// client's own brand runs thinner, so 5 of theirs match the same target.
// Writes only client_portion_note, never grams/energyKcal/portionNote —
// same column-scoped trust boundary as updateMyTrainingScheduleNote (RLS's
// nutrition_plan_food_items_update_client grants row-level UPDATE, this is
// the app-level half that keeps it to the one column). Empty string clears
// it back to the trainer's own computed portionNote (see
// meal-foods-table.tsx's PortionCell, which shows this OR that, never both).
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

// The heart on a recipe: save it to the client's favourites, or remove it.
export async function setMyRecipeFavorite(recipeId: string, favorite: boolean) {
  const client = await getCurrentClient();
  const supabase = await createClient();

  const { error } = favorite
    ? await supabase
        .from("client_recipe_favorites")
        .upsert(
          { client_id: client.id, recipe_id: recipeId },
          { onConflict: "client_id,recipe_id", ignoreDuplicates: true }
        )
    : await supabase
        .from("client_recipe_favorites")
        .delete()
        .eq("client_id", client.id)
        .eq("recipe_id", recipeId);

  if (error) return { ok: false as const, error: "Nepodařilo se to uložit." };
  revalidatePath("/client/plan", "layout");
  return { ok: true as const };
}

// "Přidat vlastní recept": the client picks foods from their plan's jídlo
// (one per makroživina, in the builder) and adds a name, time, what goes
// in to taste and the steps. Only the chosen food item ids come from the
// client: which foods and which tuk row they are is read here from the plan
// itself (through the client's own RLS). Stored in the recipe library with
// client_id set, so it works like any recipe (their grams, favourites) and
// only they see it.
export async function saveMyRecipe(
  assignmentId: string,
  mealType: string,
  foodItemIds: string[],
  formData: FormData
) {
  const client = await getCurrentClient();
  const supabase = await createClient();

  const title = String(formData.get("title") ?? "").trim().slice(0, 80);
  const extras = String(formData.get("extras") ?? "").trim().slice(0, 300) || null;
  // One field per step (RecipeStepsField); a line break inside one splits it too.
  const steps = formData
    .getAll("steps")
    .flatMap((value) => String(value).split("\n"))
    .map((step) => step.trim())
    .filter(Boolean)
    .slice(0, 15);
  const minutes = Math.min(Math.max(Math.round(Number(formData.get("minutes")) || 15), 1), 600);
  if (!title) return { ok: false as const, error: "Napiš název receptu." };
  if (steps.length === 0) return { ok: false as const, error: "Napiš aspoň jeden krok postupu." };
  if (foodItemIds.length < 2 || foodItemIds.length > 3) {
    return { ok: false as const, error: "Vyber suroviny do receptu." };
  }

  const { data: rows, error: rowsError } = await supabase
    .from("nutrition_plan_food_items")
    .select("id, foodId:food_id, score, assignmentId:assignment_id, food:nutrition_foods ( name, macro )")
    .in("id", foodItemIds)
    .returns<
      {
        id: string;
        foodId: string;
        score: number | null;
        assignmentId: string;
        food: { name: string; macro: string } | null;
      }[]
    >();
  if (
    rowsError ||
    !rows ||
    rows.length !== foodItemIds.length ||
    rows.some((row) => row.assignmentId !== assignmentId || !row.food)
  ) {
    return { ok: false as const, error: "Recept se nepodařilo uložit." };
  }

  const tuk = rows.find((row) => row.food!.macro === "Tuky");
  const ingredients = rows.map((row) => {
    const name = row.food!.name.replace(/\s*\(.*\)$/, "");
    return {
      foodId: row.foodId,
      slot: row.food!.macro,
      share: 1,
      label: name.charAt(0).toLocaleLowerCase("cs") + name.slice(1),
    };
  });

  const { data: saved, error } = await supabase
    .from("nutrition_recipe_library")
    .insert({
      client_id: client.id,
      meal_types: [mealType],
      title,
      minutes,
      extras,
      steps,
      ingredients,
      tuky_score: tuk?.score ?? null,
    })
    .select("id")
    .single<{ id: string }>();
  if (error || !saved) return { ok: false as const, error: "Recept se nepodařilo uložit." };

  revalidatePath(`/client/plan/${assignmentId}`, "layout");
  return { ok: true as const, recipeId: saved.id };
}

// Edits the text of one of the client's own recipes (name, time, what goes
// in to taste, steps). The foods stay: a different combination is a new
// recipe. RLS allows only their own.
export async function updateMyRecipe(assignmentId: string, recipeId: string, formData: FormData) {
  const client = await getCurrentClient();
  const supabase = await createClient();

  const title = String(formData.get("title") ?? "").trim().slice(0, 80);
  const extras = String(formData.get("extras") ?? "").trim().slice(0, 300) || null;
  // One field per step (RecipeStepsField); a line break inside one splits it too.
  const steps = formData
    .getAll("steps")
    .flatMap((value) => String(value).split("\n"))
    .map((step) => step.trim())
    .filter(Boolean)
    .slice(0, 15);
  const minutes = Math.min(Math.max(Math.round(Number(formData.get("minutes")) || 15), 1), 600);
  if (!title) return { ok: false as const, error: "Napiš název receptu." };
  if (steps.length === 0) return { ok: false as const, error: "Napiš aspoň jeden krok postupu." };

  const { error } = await supabase
    .from("nutrition_recipe_library")
    .update({ title, minutes, extras, steps })
    .eq("id", recipeId)
    .eq("client_id", client.id);
  if (error) return { ok: false as const, error: "Recept se nepodařilo uložit." };

  revalidatePath(`/client/plan/${assignmentId}`, "layout");
  return { ok: true as const };
}

// Deletes one of the client's own recipes (RLS allows only their own).
export async function deleteMyRecipe(assignmentId: string, recipeId: string) {
  const client = await getCurrentClient();
  const supabase = await createClient();
  const { error } = await supabase
    .from("nutrition_recipe_library")
    .delete()
    .eq("id", recipeId)
    .eq("client_id", client.id);
  if (error) return { ok: false as const, error: "Recept se nepodařilo smazat." };
  revalidatePath(`/client/plan/${assignmentId}`, "layout");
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
  const client = await getCurrentClient();
  await scheduleLectureEmails(supabase, lectureId, {
    name: client.name,
    email: client.email,
    phone: client.phone,
    salutation: client.salutation,
  });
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
