"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

const ASSIGNMENT_STATUSES = ["active", "paused", "ended"] as const;

function isAssignmentStatus(
  value: string
): value is (typeof ASSIGNMENT_STATUSES)[number] {
  return (ASSIGNMENT_STATUSES as readonly string[]).includes(value);
}

const TIME_OF_DAY = ["rano", "odpoledne", "vecer"] as const;

function isTimeOfDay(value: string): value is (typeof TIME_OF_DAY)[number] {
  return (TIME_OF_DAY as readonly string[]).includes(value);
}

// A client belongs directly to the provider who created them (clients.provider_id)
// — independent of whatever services they do or don't have (see schema.ts).
async function assertOwnsClient(
  supabase: SupabaseClient,
  clientId: string,
  providerId: string
) {
  const { data } = await supabase
    .from("clients")
    .select("id")
    .eq("id", clientId)
    .eq("provider_id", providerId)
    .maybeSingle();

  if (!data) redirect("/admin/clients");
}

// Just the client record — no service required. Services are added
// afterward, one at a time, via createAssignment below (same as adding any
// other service later); a client can sit with zero services indefinitely.
export async function createNewClient(formData: FormData) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim() || null;

  if (!name || !email) {
    redirect(
      `/admin/clients/new?error=${encodeURIComponent(
        "Vyplňte jméno a e-mail."
      )}`
    );
  }

  const { data: newClient, error } = await supabase
    .from("clients")
    .insert({ name, email, phone, provider_id: provider.id })
    .select("id")
    .single();

  if (error) {
    const message =
      error.code === "23505"
        ? "Klient s tímto e-mailem už existuje."
        : "Klienta se nepodařilo uložit.";
    redirect(`/admin/clients/new?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/admin/clients");
  redirect(`/admin/clients/${newClient.id}`);
}

// GDPR right-to-erasure. Deletes the `clients` row — every child table
// (anamnesis, measurements, assignments and everything nested under them,
// consultations, lecture registrations) cascades from it, see the
// clients_delete_provider comment in schema.ts. calendar_events is the one
// deliberate exception: its client_id is set null, not cascaded, so the
// provider's own calendar history survives, just anonymized. If the client
// had claimed a client-zone login, that auth user is deleted too — the row
// disappearing shouldn't leave a login nothing points to anymore.
export async function deleteClientPermanently(
  clientId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const { data: client } = await supabase
    .from("clients")
    .select("name, authUserId:auth_user_id")
    .eq("id", clientId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!client) redirect("/admin/clients");

  const confirmName = String(formData.get("confirmName") ?? "").trim();
  if (confirmName !== client.name) {
    redirect(
      `/admin/clients/${clientId}?error=${encodeURIComponent(
        "Zadané jméno se neshoduje — klient nebyl smazán."
      )}`
    );
  }

  const { error } = await supabase
    .from("clients")
    .delete()
    .eq("id", clientId)
    .eq("provider_id", provider.id);

  if (error) {
    redirect(
      `/admin/clients/${clientId}?error=${encodeURIComponent(
        "Klienta se nepodařilo smazat."
      )}`
    );
  }

  if (client.authUserId) {
    const admin = createAdminClient();
    await admin.auth.admin.deleteUser(client.authUserId);
  }

  revalidatePath("/admin/clients");
  redirect("/admin/clients?deleted=1");
}

export async function updateClientDetails(clientId: string, formData: FormData) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();
  await assertOwnsClient(supabase, clientId, provider.id);

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim() || null;

  if (!name || !email) {
    redirect(
      `/admin/clients/${clientId}?error=${encodeURIComponent(
        "Vyplňte jméno a e-mail."
      )}`
    );
  }

  const { error } = await supabase
    .from("clients")
    .update({ name, email, phone })
    .eq("id", clientId);

  if (error) {
    const message =
      error.code === "23505"
        ? "Klient s tímto e-mailem už existuje."
        : "Údaje se nepodařilo uložit.";
    redirect(`/admin/clients/${clientId}?error=${encodeURIComponent(message)}`);
  }

  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin/clients");
}

export async function updateClientNotes(clientId: string, formData: FormData) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();
  await assertOwnsClient(supabase, clientId, provider.id);

  const notes = String(formData.get("notes") ?? "").trim() || null;

  await supabase.from("clients").update({ notes }).eq("id", clientId);

  revalidatePath(`/admin/clients/${clientId}`);
}

// Sends a Supabase Auth invite email to the client so they can claim the
// client-zone account. The invite email template (supabase/templates/invite.html)
// points at /auth/confirm, which verifies the token, links the resulting
// auth user back to this `clients` row via the claim_client_account() RPC
// (drizzle/0003_claim_client_account.sql), and lands the client on
// /client/set-password.
export async function inviteClient(clientId: string) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();
  await assertOwnsClient(supabase, clientId, provider.id);

  const { data: client } = await supabase
    .from("clients")
    .select("email, authUserId:auth_user_id")
    .eq("id", clientId)
    .maybeSingle();

  if (!client) redirect("/admin/clients");
  if (client.authUserId) redirect(`/admin/clients/${clientId}`);

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.inviteUserByEmail(client.email);

  if (error) {
    redirect(
      `/admin/clients/${clientId}?error=${encodeURIComponent(
        error.code === "email_exists"
          ? "Tento e-mail už má Supabase Auth účet (možná od jiné role)."
          : "Pozvánku se nepodařilo odeslat."
      )}`
    );
  }

  revalidatePath(`/admin/clients/${clientId}`);
  redirect(`/admin/clients/${clientId}?invited=1`);
}

export async function createAssignment(clientId: string, formData: FormData) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();
  await assertOwnsClient(supabase, clientId, provider.id);

  const serviceTypeId = String(formData.get("serviceTypeId") ?? "");
  if (!serviceTypeId) redirect(`/admin/clients/${clientId}`);

  const { data: service } = await supabase
    .from("service_types")
    .select("priceCents:price_cents")
    .eq("id", serviceTypeId)
    .maybeSingle();

  if (!service) redirect(`/admin/clients/${clientId}`);

  await supabase.from("client_service_assignments").insert({
    client_id: clientId,
    service_type_id: serviceTypeId,
    provider_id: provider.id,
    price_cents: service.priceCents,
    status: "active",
  });

  revalidatePath(`/admin/clients/${clientId}`);
}

export async function updateAssignmentCareNotes(
  assignmentId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();
  const careNotes = String(formData.get("careNotes") ?? "").trim() || null;

  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("clientId:client_id")
    .eq("id", assignmentId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!assignment) redirect("/admin/clients");

  await supabase
    .from("client_service_assignments")
    .update({ care_notes: careNotes })
    .eq("id", assignmentId);

  revalidatePath(`/admin/clients/${assignment.clientId}`);
}

export async function addMeasurement(clientId: string, formData: FormData) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();
  await assertOwnsClient(supabase, clientId, provider.id);

  const measuredAt = String(formData.get("measuredAt") ?? "");
  const weightKg = Number(formData.get("weightKg"));
  const note = String(formData.get("note") ?? "").trim() || null;

  if (!measuredAt || !Number.isFinite(weightKg) || weightKg <= 0) {
    redirect(
      `/admin/clients/${clientId}?tab=mereni&error=${encodeURIComponent(
        "Vyplňte datum a váhu."
      )}`
    );
  }

  await supabase.from("client_measurements").insert({
    client_id: clientId,
    measured_at: measuredAt,
    weight_kg: weightKg,
    note,
  });

  revalidatePath(`/admin/clients/${clientId}`);
}

export async function deleteMeasurement(
  clientId: string,
  measurementId: string
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();
  await assertOwnsClient(supabase, clientId, provider.id);

  await supabase
    .from("client_measurements")
    .delete()
    .eq("id", measurementId)
    .eq("client_id", clientId);

  revalidatePath(`/admin/clients/${clientId}`);
}

// One row per InBody scan, transcribed from the printout — see schema.ts's
// clientInbodyMeasurements comment for why every field is required.
export async function addInbodyMeasurement(clientId: string, formData: FormData) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();
  await assertOwnsClient(supabase, clientId, provider.id);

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
      `/admin/clients/${clientId}?tab=mereni&error=${encodeURIComponent(
        "Vyplňte datum a všechny hodnoty InBody měření."
      )}`
    );
  }

  await supabase.from("client_inbody_measurements").insert({
    client_id: clientId,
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

  revalidatePath(`/admin/clients/${clientId}`);
}

export async function deleteInbodyMeasurement(
  clientId: string,
  measurementId: string
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();
  await assertOwnsClient(supabase, clientId, provider.id);

  await supabase
    .from("client_inbody_measurements")
    .delete()
    .eq("id", measurementId)
    .eq("client_id", clientId);

  revalidatePath(`/admin/clients/${clientId}`);
}

// Creates the plan "shell" only — daily macro targets, no meal targets or
// food items yet — and redirects straight to the editor, same pattern as
// createTrainingPlan. Nutrition stays 1:1 with the assignment (unlike
// training plans), so there's no title prompt here.
export async function createNutritionPlan(
  assignmentId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("id, clientId:client_id")
    .eq("id", assignmentId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!assignment) redirect("/admin/clients");

  const dailyKcal = Number(formData.get("dailyKcal"));
  const proteinG = Number(formData.get("proteinG"));
  const carbG = Number(formData.get("carbG"));
  const fatG = Number(formData.get("fatG"));

  if (
    ![dailyKcal, proteinG, carbG, fatG].every(
      (n) => Number.isFinite(n) && n > 0
    )
  ) {
    redirect(
      `/admin/clients/${assignment.clientId}?tab=vyziva&error=${encodeURIComponent(
        "Vyplňte platné hodnoty makroživin."
      )}`
    );
  }

  const { error } = await supabase.from("nutrition_plans").insert({
    assignment_id: assignmentId,
    daily_kcal: dailyKcal,
    protein_g: proteinG,
    carb_g: carbG,
    fat_g: fatG,
  });

  if (error) {
    redirect(
      `/admin/clients/${assignment.clientId}?tab=vyziva&error=${encodeURIComponent(
        "Plán se nepodařilo vytvořit."
      )}`
    );
  }

  revalidatePath(`/admin/clients/${assignment.clientId}`);
  redirect(`/admin/clients/${assignment.clientId}/nutrition-plan/${assignmentId}`);
}

// Creates a blank plan (just a title — days/exercises/sets are added on the
// editor page) and redirects straight there. A client can have several
// training plans to pick between (e.g. gym vs. home), so this doesn't check
// for an existing plan the way createNutritionPlan implicitly assumes one.
export async function createTrainingPlan(
  assignmentId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("id, clientId:client_id")
    .eq("id", assignmentId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!assignment) redirect("/admin/clients");

  const title = String(formData.get("title") ?? "").trim() || "Tréninkový plán";
  const notes = String(formData.get("notes") ?? "").trim() || null;

  const { data: plan, error } = await supabase
    .from("training_plans")
    .insert({ assignment_id: assignmentId, title, notes })
    .select("id")
    .single();

  if (error || !plan) {
    redirect(
      `/admin/clients/${assignment.clientId}?tab=trenink&error=${encodeURIComponent(
        "Plán se nepodařilo vytvořit."
      )}`
    );
  }

  revalidatePath(`/admin/clients/${assignment.clientId}`);
  redirect(`/admin/clients/${assignment.clientId}/training-plans/${plan.id}`);
}

// Bulk-writes the weekly schedule — one submit can plan several dates at
// once (checkboxes in the dialog), not "one day at a time," which is the
// whole point per the request that prompted this. Deliberately omits
// `note` from the upserted row when the admin left it blank, so re-planning
// a day's focus/time never clobbers a note the client already wrote there —
// see the column-level trust boundary documented on clientTrainingSchedule
// in schema.ts.
export async function upsertTrainingScheduleEntries(
  clientId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();
  await assertOwnsClient(supabase, clientId, provider.id);

  const dates = formData.getAll("dates").map(String).filter(Boolean);
  const trainingPlanId = String(formData.get("trainingPlanId") ?? "").trim() || null;
  const timeOfDayRaw = String(formData.get("timeOfDay") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();

  if (dates.length === 0) {
    redirect(
      `/admin/clients/${clientId}?tab=trenink&error=${encodeURIComponent(
        "Vyber aspoň jeden den."
      )}`
    );
  }
  if (timeOfDayRaw && !isTimeOfDay(timeOfDayRaw)) {
    redirect(
      `/admin/clients/${clientId}?tab=trenink&error=${encodeURIComponent(
        "Neplatná denní doba."
      )}`
    );
  }
  const timeOfDay = timeOfDayRaw || null;

  const rows = dates.map((date) => ({
    client_id: clientId,
    date,
    training_plan_id: trainingPlanId,
    time_of_day: timeOfDay,
    ...(note && { note }),
  }));

  const { error } = await supabase
    .from("client_training_schedule")
    .upsert(rows, { onConflict: "client_id,date" });

  if (error) {
    redirect(
      `/admin/clients/${clientId}?tab=trenink&error=${encodeURIComponent(
        "Rozvrh se nepodařilo uložit."
      )}`
    );
  }

  revalidatePath(`/admin/clients/${clientId}`);
  // The client's own training page reads this too — same cross-role
  // cache-busting reasoning as toggleAssignmentPaid above.
  revalidatePath("/client", "layout");
}

// Unassigns a day's plan/time (e.g. admin changed their mind) without
// touching whatever note the client may have already written there.
export async function clearTrainingScheduleEntry(clientId: string, date: string) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();
  await assertOwnsClient(supabase, clientId, provider.id);

  await supabase
    .from("client_training_schedule")
    .update({ training_plan_id: null, time_of_day: null })
    .eq("client_id", clientId)
    .eq("date", date);

  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/client", "layout");
}

export async function updateAssignmentStatus(
  assignmentId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();
  const status = String(formData.get("status") ?? "");

  if (!isAssignmentStatus(status)) redirect("/admin/clients");

  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("clientId:client_id")
    .eq("id", assignmentId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!assignment) redirect("/admin/clients");

  await supabase
    .from("client_service_assignments")
    .update({ status })
    .eq("id", assignmentId);

  revalidatePath(`/admin/clients/${assignment.clientId}`);
}

// Gates the client zone's Výživa/Trénink nav tabs (see
// getClientNutritionPlanAssignmentId / getClientTrainingPlanAssignmentId) —
// having a plan isn't enough on its own, the assignment also has to be
// marked paid here first.
export async function toggleAssignmentPaid(
  assignmentId: string,
  paid: boolean
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("clientId:client_id")
    .eq("id", assignmentId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!assignment) redirect("/admin/clients");

  await supabase
    .from("client_service_assignments")
    .update({ paid_at: paid ? new Date().toISOString() : null })
    .eq("id", assignmentId);

  revalidatePath(`/admin/clients/${assignment.clientId}`);
  // The nav tabs this gates are fetched in the client zone's layout, which
  // Next.js otherwise keeps serving from its router cache across soft
  // navigations — an admin toggling this from a different browser/session
  // than the client's own wouldn't otherwise ever bust that cache.
  revalidatePath("/client", "layout");
}

// Cash/bank-transfer payments never touch Stripe, but should still show up
// as a real row in the payments ledger (not just the paid_at flag above) —
// same end state confirm_mock_payment() reaches for the client-checkout
// path (drizzle/0026), minus the Stripe ids, which is what
// paymentSourceLabel() (lib/db/queries/payments.ts) keys off of to label
// this "Ručně zaznamenáno" instead of "Stripe". payments_insert_provider /
// payments_update_provider (also from 0026) already grant this — no new
// migration needed.
export async function recordManualPayment(
  assignmentId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("clientId:client_id, currency")
    .eq("id", assignmentId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!assignment) redirect("/admin/clients");

  const amountKc = Number(formData.get("amountKc"));
  if (!Number.isFinite(amountKc) || amountKc <= 0) {
    redirect(
      `/admin/clients/${assignment.clientId}?error=${encodeURIComponent(
        "Vyplňte platnou částku."
      )}`
    );
  }
  const amountCents = Math.round(amountKc * 100);
  const now = new Date().toISOString();

  const { error } = await supabase.from("payments").insert({
    assignment_id: assignmentId,
    amount_cents: amountCents,
    currency: assignment.currency,
    status: "succeeded",
    is_mock: false,
    paid_at: now,
  });

  if (error) {
    redirect(
      `/admin/clients/${assignment.clientId}?error=${encodeURIComponent(
        "Platbu se nepodařilo zaznamenat."
      )}`
    );
  }

  await supabase
    .from("client_service_assignments")
    .update({ paid_at: now })
    .eq("id", assignmentId);

  revalidatePath(`/admin/clients/${assignment.clientId}`);
  revalidatePath("/admin/payments");
  revalidatePath("/client", "layout");
}

// Consultations are a simple dated log entry (date + rich-text write-up),
// not tied to the booking calendar — see schema.ts's clientConsultations
// comment for why this doesn't reuse calendar_events.
export async function createConsultationNote(
  clientId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();
  await assertOwnsClient(supabase, clientId, provider.id);

  const occurredAt = String(formData.get("occurredAt") ?? "");
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (!occurredAt) {
    redirect(
      `/admin/clients/${clientId}?tab=konzultace&error=${encodeURIComponent(
        "Vyplňte datum."
      )}`
    );
  }

  const { error } = await supabase.from("client_consultations").insert({
    client_id: clientId,
    occurred_at: occurredAt,
    notes,
  });

  if (error) {
    redirect(
      `/admin/clients/${clientId}?tab=konzultace&error=${encodeURIComponent(
        "Konzultaci se nepodařilo uložit."
      )}`
    );
  }

  revalidatePath(`/admin/clients/${clientId}`);
}

export async function updateConsultationNote(
  clientId: string,
  consultationId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();
  await assertOwnsClient(supabase, clientId, provider.id);

  const occurredAt = String(formData.get("occurredAt") ?? "");
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (!occurredAt) {
    redirect(
      `/admin/clients/${clientId}?tab=konzultace&error=${encodeURIComponent(
        "Vyplňte datum."
      )}`
    );
  }

  await supabase
    .from("client_consultations")
    .update({ occurred_at: occurredAt, notes })
    .eq("id", consultationId)
    .eq("client_id", clientId);

  revalidatePath(`/admin/clients/${clientId}`);
}

export async function deleteConsultationNote(
  clientId: string,
  consultationId: string
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();
  await assertOwnsClient(supabase, clientId, provider.id);

  await supabase
    .from("client_consultations")
    .delete()
    .eq("id", consultationId)
    .eq("client_id", clientId);

  revalidatePath(`/admin/clients/${clientId}`);
}
