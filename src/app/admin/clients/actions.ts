"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getProviderContext } from "@/lib/auth/get-current-provider";
import { dateKeyLocal, isValidDateString, todayDateString } from "@/lib/date";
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
import { duplicateTrainingPlan } from "@/lib/db/mutations/training";
import { findCatalogPackage, validUntilFromToday } from "@/lib/packages";
import { redirectWithError } from "@/lib/redirect-with-error";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SupabaseClient } from "@supabase/supabase-js";

const ASSIGNMENT_STATUSES = ["active", "paused", "ended"] as const;

function isAssignmentStatus(
  value: string
): value is (typeof ASSIGNMENT_STATUSES)[number] {
  return (ASSIGNMENT_STATUSES as readonly string[]).includes(value);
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
  const { provider, supabase } = await getProviderContext();

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim() || null;

  if (!name || !email) {
    redirectWithError("/admin/clients/new", "Vyplňte jméno a e-mail.");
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
    redirectWithError("/admin/clients/new", message);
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
  const { provider, supabase } = await getProviderContext();

  const { data: client } = await supabase
    .from("clients")
    .select("name, authUserId:auth_user_id")
    .eq("id", clientId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!client) redirect("/admin/clients");

  const confirmName = String(formData.get("confirmName") ?? "").trim();
  if (confirmName !== client.name) {
    redirectWithError(
      `/admin/clients/${clientId}`,
      "Zadané jméno se neshoduje — klient nebyl smazán."
    );
  }

  const { error } = await supabase
    .from("clients")
    .delete()
    .eq("id", clientId)
    .eq("provider_id", provider.id);

  if (error) {
    redirectWithError(`/admin/clients/${clientId}`, "Klienta se nepodařilo smazat.");
  }

  if (client.authUserId) {
    const admin = createAdminClient();
    await admin.auth.admin.deleteUser(client.authUserId);
  }

  revalidatePath("/admin/clients");
  redirect("/admin/clients?deleted=1");
}

export async function updateClientDetails(clientId: string, formData: FormData) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim() || null;

  if (!name || !email) {
    redirectWithError(`/admin/clients/${clientId}`, "Vyplňte jméno a e-mail.");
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
    redirectWithError(`/admin/clients/${clientId}`, message);
  }

  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin/clients");
}

export async function updateClientNotes(clientId: string, formData: FormData) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const notes = String(formData.get("notes") ?? "").trim() || null;

  const { error } = await supabase
    .from("clients")
    .update({ notes })
    .eq("id", clientId);

  if (error) {
    redirectWithError(`/admin/clients/${clientId}`, "Poznámku se nepodařilo uložit.");
  }

  revalidatePath(`/admin/clients/${clientId}`);
}

// Sends a Supabase Auth invite email to the client so they can claim the
// client-zone account. The invite email template (supabase/templates/invite.html)
// points at /auth/confirm, which verifies the token, links the resulting
// auth user back to this `clients` row via the claim_client_account() RPC
// (drizzle/0003_claim_client_account.sql), and lands the client on
// /client/set-password.
export async function inviteClient(clientId: string) {
  const { provider, supabase } = await getProviderContext();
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
    redirectWithError(
      `/admin/clients/${clientId}`,
      error.code === "email_exists"
        ? "Tento e-mail už má Supabase Auth účet (možná od jiné role)."
        : "Pozvánku se nepodařilo odeslat."
    );
  }

  revalidatePath(`/admin/clients/${clientId}`);
  redirect(`/admin/clients/${clientId}?invited=1`);
}

export async function createAssignment(clientId: string, formData: FormData) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const serviceTypeId = String(formData.get("serviceTypeId") ?? "");
  if (!serviceTypeId) redirect(`/admin/clients/${clientId}`);

  const { data: service } = await supabase
    .from("service_types")
    .select("slug, priceCents:price_cents")
    .eq("id", serviceTypeId)
    .maybeSingle();

  if (!service) redirect(`/admin/clients/${clientId}`);

  // Optional package size: units = počet konzultací/tréninků, price = cena
  // za celý balíček. Balíček z ceníku (PACKAGE_CATALOG) dostane cenu se
  // slevou a platnost sám; jinak jednotková cena × počet a bez platnosti.
  // Obojí jde ve formuláři přepsat ručně.
  const unitsRaw = String(formData.get("units") ?? "").trim();
  const units = unitsRaw === "" ? null : Number(unitsRaw);
  if (units !== null && (!Number.isInteger(units) || units < 1)) {
    redirectWithError(`/admin/clients/${clientId}`, "Počet v balíčku musí být kladné celé číslo.");
  }

  const priceRaw = String(formData.get("price") ?? "").trim().replace(/\s/g, "").replace(",", ".");
  const price = priceRaw === "" ? null : Number(priceRaw);
  if (price !== null && (!Number.isFinite(price) || price < 0)) {
    redirectWithError(`/admin/clients/${clientId}`, "Cena musí být kladné číslo.");
  }

  const validUntilRaw = String(formData.get("validUntil") ?? "").trim();
  if (validUntilRaw !== "" && !isValidDateString(validUntilRaw)) {
    redirectWithError(`/admin/clients/${clientId}`, "Neplatné datum platnosti.");
  }

  const catalogPackage = units ? findCatalogPackage(service.slug, units) : null;
  const defaultPriceCents = catalogPackage
    ? catalogPackage.priceCents
    : units
      ? service.priceCents * units
      : service.priceCents;

  const { error } = await supabase.from("client_service_assignments").insert({
    client_id: clientId,
    service_type_id: serviceTypeId,
    provider_id: provider.id,
    units,
    price_cents: price !== null ? Math.round(price * 100) : defaultPriceCents,
    valid_until:
      validUntilRaw ||
      (catalogPackage ? validUntilFromToday(catalogPackage.validMonths) : null),
    status: "active",
  });

  if (error) {
    redirectWithError(`/admin/clients/${clientId}`, "Službu se nepodařilo přidat.");
  }

  revalidatePath(`/admin/clients/${clientId}`);
}

export async function updateAssignmentCareNotes(
  assignmentId: string,
  formData: FormData
) {
  const { provider, supabase } = await getProviderContext();
  const careNotes = String(formData.get("careNotes") ?? "").trim() || null;

  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("clientId:client_id")
    .eq("id", assignmentId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!assignment) redirect("/admin/clients");

  const { error } = await supabase
    .from("client_service_assignments")
    .update({ care_notes: careNotes })
    .eq("id", assignmentId);

  if (error) {
    redirectWithError(
      `/admin/clients/${assignment.clientId}`,
      "Poznámku se nepodařilo uložit."
    );
  }

  revalidatePath(`/admin/clients/${assignment.clientId}`);
}

export async function addMeasurement(clientId: string, formData: FormData) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const input = parseMeasurementInput(formData);
  if (!input) {
    redirectWithError(`/admin/clients/${clientId}?tab=mereni`, "Vyplňte datum a hmotnost.");
  }

  const { error } = await insertMeasurement(supabase, clientId, input);
  if (error) {
    redirectWithError(
      `/admin/clients/${clientId}?tab=mereni`,
      "Měření se nepodařilo uložit."
    );
  }

  await insertClientNotification(supabase, clientId, "measurement_added", {
    body: `${input.weightKg} kg`,
    link: "/client/mereni",
  });

  revalidatePath(`/admin/clients/${clientId}`);
}

export async function deleteMeasurement(
  clientId: string,
  measurementId: string
) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const { error } = await supabase
    .from("client_measurements")
    .delete()
    .eq("id", measurementId)
    .eq("client_id", clientId);

  if (error) {
    redirectWithError(`/admin/clients/${clientId}`, "Měření se nepodařilo smazat.");
  }

  revalidatePath(`/admin/clients/${clientId}`);
}

export async function addInbodyMeasurement(clientId: string, formData: FormData) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const input = parseInbodyMeasurementInput(formData);
  if (!input) {
    redirectWithError(
      `/admin/clients/${clientId}?tab=mereni`,
      "Vyplňte datum a všechny hodnoty InBody měření."
    );
  }

  const report = readInbodyReportFile(formData);
  if (report.error) {
    redirectWithError(`/admin/clients/${clientId}?tab=mereni`, report.error);
  }
  let reportPath: string | null = null;
  if (report.file) {
    try {
      reportPath = await uploadInbodyReport(supabase, clientId, report.file);
    } catch (uploadError) {
      console.error("InBody report upload failed:", uploadError);
      redirectWithError(`/admin/clients/${clientId}?tab=mereni`, "Protokol se nepodařilo nahrát.");
    }
  }

  const { error } = await insertInbodyMeasurement(supabase, clientId, input, reportPath);
  if (error) {
    await removeInbodyReportBestEffort(supabase, reportPath);
    redirectWithError(
      `/admin/clients/${clientId}?tab=mereni`,
      "InBody měření se nepodařilo uložit."
    );
  }

  await insertClientNotification(supabase, clientId, "inbody_measurement_added", {
    link: "/client/mereni",
  });

  revalidatePath(`/admin/clients/${clientId}`);
}

export async function deleteInbodyMeasurement(
  clientId: string,
  measurementId: string
) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const { data: deleted, error } = await supabase
    .from("client_inbody_measurements")
    .delete()
    .eq("id", measurementId)
    .eq("client_id", clientId)
    .select("reportPath:report_path")
    .maybeSingle();

  if (error) {
    redirectWithError(`/admin/clients/${clientId}`, "InBody měření se nepodařilo smazat.");
  }

  await removeInbodyReportBestEffort(supabase, deleted?.reportPath ?? null);
  revalidatePath(`/admin/clients/${clientId}`);
}

// Admin "Nahrát protokol" in the InBody detail: attaches (or replaces) the
// printout on an existing measurement, e.g. when InBody Brno or the client
// sends the PDF only after the values were entered.
export async function attachInbodyReport(
  clientId: string,
  measurementId: string,
  formData: FormData
) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const report = readInbodyReportFile(formData);
  if (report.error) return { ok: false as const, error: report.error };
  if (!report.file) return { ok: false as const, error: "Vyber soubor s protokolem." };

  const { data: measurement } = await supabase
    .from("client_inbody_measurements")
    .select("reportPath:report_path")
    .eq("id", measurementId)
    .eq("client_id", clientId)
    .maybeSingle();
  if (!measurement) return { ok: false as const, error: "Měření nebylo nalezeno." };

  let reportPath: string;
  try {
    reportPath = await uploadInbodyReport(supabase, clientId, report.file);
  } catch (uploadError) {
    console.error("InBody report upload failed:", uploadError);
    return { ok: false as const, error: "Protokol se nepodařilo nahrát." };
  }

  const { error } = await supabase
    .from("client_inbody_measurements")
    .update({ report_path: reportPath })
    .eq("id", measurementId)
    .eq("client_id", clientId);
  if (error) {
    await removeInbodyReportBestEffort(supabase, reportPath);
    return { ok: false as const, error: "Protokol se nepodařilo uložit." };
  }

  await removeInbodyReportBestEffort(supabase, measurement.reportPath);
  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/client/mereni");
  return { ok: true as const };
}

function parseMacros(clientId: string, formData: FormData) {
  const dailyKcal = Number(formData.get("dailyKcal"));
  const proteinG = Number(formData.get("proteinG"));
  const carbG = Number(formData.get("carbG"));
  const fatG = Number(formData.get("fatG"));
  // Only ever set via the CEP calculator's "Použít do plánu" step — null/0
  // just means dailyKcal came from somewhere else.
  const pal = String(formData.get("pal") ?? "").trim() || null;
  const deficitSurplusRaw = Number(formData.get("deficitSurplus"));
  const deficitSurplus = Number.isFinite(deficitSurplusRaw) ? deficitSurplusRaw : 0;

  if (
    ![dailyKcal, proteinG, carbG, fatG].every(
      (n) => Number.isFinite(n) && n > 0
    )
  ) {
    redirectWithError(
      `/admin/clients/${clientId}?tab=vyziva`,
      "Vyplňte platné hodnoty makroživin."
    );
  }

  return { dailyKcal, proteinG, carbG, fatG, pal, deficitSurplus };
}

// Creates the plan "shell" only — daily macro targets, no meal targets or
// food items yet — and redirects straight to the editor, same pattern as
// createTrainingPlan. Nutrition stays 1:1 with the assignment (unlike
// training plans), so there's no title prompt here.
export async function createNutritionPlan(
  assignmentId: string,
  formData: FormData
) {
  const { provider, supabase } = await getProviderContext();

  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("id, clientId:client_id")
    .eq("id", assignmentId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!assignment) redirect("/admin/clients");

  const { dailyKcal, proteinG, carbG, fatG, pal, deficitSurplus } = parseMacros(
    assignment.clientId,
    formData
  );

  const { data: plan, error } = await supabase
    .from("nutrition_plans")
    .insert({
      assignment_id: assignmentId,
      daily_kcal: dailyKcal,
      protein_g: proteinG,
      carb_g: carbG,
      fat_g: fatG,
      pal,
      deficit_surplus: deficitSurplus,
    })
    .select("id")
    .single();

  if (error || !plan) {
    redirectWithError(
      `/admin/clients/${assignment.clientId}?tab=vyziva`,
      "Plán se nepodařilo vytvořit."
    );
  }

  await insertClientNotification(supabase, assignment.clientId, "nutrition_plan_assigned", {
    link: `/client/plan/${assignmentId}`,
  });

  revalidatePath(`/admin/clients/${assignment.clientId}`);
  redirect(`/admin/clients/${assignment.clientId}/nutrition-plan/${plan.id}`);
}

// Same as createNutritionPlan, but for a client who doesn't have the
// nutrition-plan service assigned yet — the Výživový plán tab only shows
// assignments in "cyclic" mode (see vyzivaAssignments in the client detail
// page), so a client with just reactive vyziva consultations (vstupní /
// kontrolní konzultace) has no assignment to attach a plan to until one is
// created here first.
export async function createNutritionPlanForClient(
  clientId: string,
  serviceTypeId: string,
  formData: FormData
) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const { dailyKcal, proteinG, carbG, fatG, pal, deficitSurplus } = parseMacros(
    clientId,
    formData
  );

  const { data: service } = await supabase
    .from("service_types")
    .select("priceCents:price_cents")
    .eq("id", serviceTypeId)
    .maybeSingle();

  if (!service) redirect(`/admin/clients/${clientId}`);

  const { data: assignment, error: assignmentError } = await supabase
    .from("client_service_assignments")
    .insert({
      client_id: clientId,
      service_type_id: serviceTypeId,
      provider_id: provider.id,
      price_cents: service.priceCents,
      status: "active",
    })
    .select("id")
    .single();

  if (assignmentError || !assignment) {
    redirectWithError(
      `/admin/clients/${clientId}?tab=vyziva`,
      "Výživový plán se nepodařilo vytvořit."
    );
  }

  const { data: plan, error } = await supabase
    .from("nutrition_plans")
    .insert({
      assignment_id: assignment.id,
      daily_kcal: dailyKcal,
      protein_g: proteinG,
      carb_g: carbG,
      fat_g: fatG,
      pal,
      deficit_surplus: deficitSurplus,
    })
    .select("id")
    .single();

  if (error || !plan) {
    redirectWithError(
      `/admin/clients/${clientId}?tab=vyziva`,
      "Plán se nepodařilo vytvořit."
    );
  }

  await insertClientNotification(supabase, clientId, "nutrition_plan_assigned", {
    link: `/client/plan/${assignment.id}`,
  });

  revalidatePath(`/admin/clients/${clientId}`);
  redirect(`/admin/clients/${clientId}/nutrition-plan/${plan.id}`);
}

// Creates a blank plan (just a title — days/exercises/sets are added on the
// editor page) and redirects straight there. A client can have several
// training plans to pick between (e.g. gym vs. home), so this doesn't check
// for an existing plan the way createNutritionPlan implicitly assumes one.
export async function createTrainingPlan(
  assignmentId: string,
  formData: FormData
) {
  const { provider, supabase } = await getProviderContext();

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
    redirectWithError(
      `/admin/clients/${assignment.clientId}?tab=trenink`,
      "Plán se nepodařilo vytvořit."
    );
  }

  // Every exercise needs a day to hang off (training_plan_exercises.day_id
  // is required) even though "days" aren't their own concept in the UI
  // anymore — one plan variant is what used to be a day. Created here
  // (provider-only) rather than lazily on read, since the client-facing
  // view reads the same plan and has no insert grant on
  // training_plan_days.
  const { error: dayError } = await supabase
    .from("training_plan_days")
    .insert({ plan_id: plan.id, assignment_id: assignmentId, name: "Trénink" });

  if (dayError) {
    redirectWithError(
      `/admin/clients/${assignment.clientId}?tab=trenink`,
      "Plán se nepodařilo vytvořit."
    );
  }

  await insertClientNotification(supabase, assignment.clientId, "training_plan_assigned", {
    body: title,
    link: `/client/trenink/${assignmentId}/${plan.id}`,
  });

  revalidatePath(`/admin/clients/${assignment.clientId}`);
  redirect(`/admin/clients/${assignment.clientId}/training-plans/${plan.id}`);
}

// "day" = every day; "1"–"4" = every N weeks — same values/meaning as
// addAvailabilityWindow's FREQUENCY_VALUES (src/app/admin/actions.ts), so
// the two "Opakuje se" pickers behave identically. Unlike availability
// (which just stores the recurrence rule and expands it on read),
// scheduling a training has to materialize one real, independently
// editable plan copy per day (see duplicateTrainingPlan) — so this always
// needs a bounded range, never "repeats forever."
const SCHEDULE_FREQUENCY_VALUES = ["day", "1", "2", "3", "4"] as const;

function scheduleFrequencyStepDays(frequency: string) {
  return frequency === "day" ? 1 : Number(frequency) * 7;
}

// Every date from startDate to endDate (inclusive) stepping by the
// frequency's day count — mirrors the on-the-fly recurrence check in
// week-calendar.tsx's blockAppliesOnDay, just materialized into a concrete
// list instead of evaluated per-day at read time.
function datesInRange(startDate: string, endDate: string, frequency: string) {
  const step = scheduleFrequencyStepDays(frequency);
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  const dates: string[] = [];
  for (let d = start; d.getTime() <= end.getTime(); d.setDate(d.getDate() + step)) {
    dates.push(dateKeyLocal(d));
  }
  return dates;
}

// Rutina + volitelné opakování → jeden nezávislý, samostatně upravitelný
// plán (duplicateTrainingPlan) na každý vygenerovaný den, hned napojený do
// client_training_schedule. Nahrazuje dřívější "vyber víc dní z týdne +
// jeden plán" (upsertTrainingScheduleEntries) — plánování na týdny dopředu
// ručním klikáním po jednotlivých dnech je teď jedno odeslání.
export async function scheduleTrainingRecurrence(
  clientId: string,
  formData: FormData
) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const trainingPlanId = String(formData.get("trainingPlanId") ?? "").trim();
  const startDate = String(formData.get("startDate") ?? "").trim();
  const repeats = formData.get("repeats") === "on";
  const frequency = repeats ? String(formData.get("frequency") ?? "1") : "1";
  const endDateInput = repeats ? String(formData.get("endDate") ?? "").trim() : "";
  const note = String(formData.get("note") ?? "").trim();

  if (!trainingPlanId) {
    redirectWithError(`/admin/clients/${clientId}?tab=trenink`, "Vyber rutinu.");
  }
  if (!isValidDateString(startDate)) {
    redirectWithError(`/admin/clients/${clientId}?tab=trenink`, "Vyplňte platné datum.");
  }
  if (!(SCHEDULE_FREQUENCY_VALUES as readonly string[]).includes(frequency)) {
    redirectWithError(`/admin/clients/${clientId}?tab=trenink`, "Neplatná četnost opakování.");
  }
  if (repeats && !isValidDateString(endDateInput)) {
    redirectWithError(`/admin/clients/${clientId}?tab=trenink`, "Vyplňte, do kdy se má opakovat.");
  }
  const endDate = repeats ? endDateInput : startDate;
  if (endDate < startDate) {
    redirectWithError(`/admin/clients/${clientId}?tab=trenink`, "Konec musí být po začátku.");
  }

  // The picked rutina has to actually be one of this client's own plans —
  // assertOwnsClient above only checked the client itself, not that this
  // specific plan id belongs to them.
  const { data: sourcePlan } = await supabase
    .from("training_plans")
    .select("id, assignmentId:assignment_id, assignment:client_service_assignments(clientId:client_id)")
    .eq("id", trainingPlanId)
    .maybeSingle<{
      id: string;
      assignmentId: string;
      assignment: { clientId: string } | null;
    }>();
  if (!sourcePlan || sourcePlan.assignment?.clientId !== clientId) {
    redirectWithError(`/admin/clients/${clientId}?tab=trenink`, "Rutina nenalezena.");
    return;
  }

  const dates = datesInRange(startDate, endDate, frequency);

  for (const date of dates) {
    const newPlanId = await duplicateTrainingPlan(
      supabase,
      sourcePlan.id,
      sourcePlan.assignmentId
    );
    const { error } = await supabase.from("client_training_schedule").upsert(
      {
        client_id: clientId,
        date,
        training_plan_id: newPlanId,
        ...(note && { note }),
      },
      { onConflict: "client_id,date" }
    );
    if (error) {
      redirectWithError(`/admin/clients/${clientId}?tab=trenink`, "Rozvrh se nepodařilo uložit.");
    }
  }

  revalidatePath(`/admin/clients/${clientId}`);
  // The client's own training page reads this too — same cross-role
  // cache-busting reasoning as toggleAssignmentPaid above.
  revalidatePath("/client", "layout");
}

// Unassigns a day's plan/time (e.g. admin changed their mind) without
// touching whatever note the client may have already written there.
export async function clearTrainingScheduleEntry(clientId: string, date: string) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const { error } = await supabase
    .from("client_training_schedule")
    .update({ training_plan_id: null, time_of_day: null })
    .eq("client_id", clientId)
    .eq("date", date);

  if (error) {
    redirectWithError(`/admin/clients/${clientId}`, "Nepodařilo se upravit rozvrh.");
  }

  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/client", "layout");
}

// The rutina/plán an already-scheduled day uses is fixed once generated
// (see scheduleTrainingRecurrence) — the only thing left editable for that
// one day from EditScheduledDayDialog is the poznámka.
export async function updateScheduledDayNote(
  clientId: string,
  date: string,
  formData: FormData
) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const note = String(formData.get("note") ?? "").trim();

  const { error } = await supabase
    .from("client_training_schedule")
    .update({ note: note || null })
    .eq("client_id", clientId)
    .eq("date", date);

  if (error) {
    redirectWithError(`/admin/clients/${clientId}?tab=trenink`, "Nepodařilo se uložit poznámku.");
  }

  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/client", "layout");
}

export async function updateAssignmentStatus(
  assignmentId: string,
  formData: FormData
) {
  const { provider, supabase } = await getProviderContext();
  const status = String(formData.get("status") ?? "");

  if (!isAssignmentStatus(status)) redirect("/admin/clients");

  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("clientId:client_id")
    .eq("id", assignmentId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!assignment) redirect("/admin/clients");

  const { error } = await supabase
    .from("client_service_assignments")
    .update({ status })
    .eq("id", assignmentId);

  if (error) {
    redirectWithError(`/admin/clients/${assignment.clientId}`, "Stav se nepodařilo změnit.");
  }

  revalidatePath(`/admin/clients/${assignment.clientId}`);
}

// Gates the client zone's Výživa/Trénink nav tabs (see
// getClientNutritionPlanAssignmentId / getMyTrainingAccess) —
// having a plan isn't enough on its own, the assignment also has to be
// marked paid here first.
export async function toggleAssignmentPaid(
  assignmentId: string,
  paid: boolean
) {
  const { provider, supabase } = await getProviderContext();

  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("clientId:client_id")
    .eq("id", assignmentId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!assignment) redirect("/admin/clients");

  const { error } = await supabase
    .from("client_service_assignments")
    .update({ paid_at: paid ? new Date().toISOString() : null })
    .eq("id", assignmentId);

  if (error) {
    redirectWithError(
      `/admin/clients/${assignment.clientId}`,
      "Nepodařilo se změnit stav platby."
    );
  }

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
  const { provider, supabase } = await getProviderContext();

  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("clientId:client_id, currency")
    .eq("id", assignmentId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!assignment) redirect("/admin/clients");

  const amountKc = Number(formData.get("amountKc"));
  if (!Number.isFinite(amountKc) || amountKc <= 0) {
    redirectWithError(`/admin/clients/${assignment.clientId}`, "Vyplňte platnou částku.");
  }
  const amountCents = Math.round(amountKc * 100);

  // The date the payment actually happened (admin-editable, e.g. logging a
  // cash payment a few days after the fact) — not necessarily "now", which
  // is only when this record itself gets created (payments.created_at,
  // left at its DB default).
  const paidAtDateRaw = String(formData.get("paidAtDate") ?? "");
  const paidAtDate = isValidDateString(paidAtDateRaw) ? paidAtDateRaw : todayDateString();
  const paidAt = new Date(`${paidAtDate}T12:00:00`).toISOString();

  const { error } = await supabase.from("payments").insert({
    assignment_id: assignmentId,
    amount_cents: amountCents,
    currency: assignment.currency,
    status: "succeeded",
    is_mock: false,
    paid_at: paidAt,
  });

  if (error) {
    redirectWithError(
      `/admin/clients/${assignment.clientId}`,
      "Platbu se nepodařilo zaznamenat."
    );
  }

  const { error: updateError } = await supabase
    .from("client_service_assignments")
    .update({ paid_at: paidAt })
    .eq("id", assignmentId);

  if (updateError) {
    redirectWithError(
      `/admin/clients/${assignment.clientId}`,
      "Platba byla zaznamenána, ale stav se nepodařilo aktualizovat."
    );
  }

  revalidatePath(`/admin/clients/${assignment.clientId}`);
  revalidatePath("/admin/payments");
  revalidatePath("/client", "layout");
}

// A "setkání" (meeting) is any calendar_event tied to a client — a
// consultation, a training session, a massage, whatever service it's for.
// It always happens at a real time, so it lives in the booking calendar
// rather than a separate dated log (that used to be client_consultations;
// kept the two disconnected, so a scheduled meeting and its write-up could
// drift apart — exactly the gap this replaced). These redirect back to the
// client's own Setkání tab, not /admin/calendar — see
// createEvent/updateEvent/deleteEvent in src/app/admin/actions.ts for the
// calendar-grid equivalents.
export async function createMeetingEvent(
  clientId: string,
  formData: FormData
) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const assignmentId = String(formData.get("assignmentId") ?? "");
  const date = String(formData.get("date") ?? "");
  const startTime = String(formData.get("startTime") ?? "");
  const endTime = String(formData.get("endTime") ?? "");
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const clientMessage = String(formData.get("clientMessage") ?? "").trim() || null;

  if (!assignmentId || !date || !startTime || !endTime) {
    redirectWithError(
      `/admin/clients/${clientId}?tab=setkani`,
      "Vyplňte službu, datum a čas."
    );
  }

  const startsAt = new Date(`${date}T${startTime}:00`);
  const endsAt = new Date(`${date}T${endTime}:00`);

  if (!(startsAt.getTime() < endsAt.getTime())) {
    redirectWithError(`/admin/clients/${clientId}?tab=setkani`, "Konec musí být po začátku.");
  }

  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("id, serviceTypeId:service_type_id")
    .eq("id", assignmentId)
    .eq("client_id", clientId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!assignment) {
    redirectWithError(`/admin/clients/${clientId}?tab=setkani`, "Neplatná služba.");
  }

  const { error } = await supabase.from("calendar_events").insert({
    provider_id: provider.id,
    client_id: clientId,
    service_type_id: assignment.serviceTypeId,
    assignment_id: assignment.id,
    starts_at: startsAt.toISOString(),
    ends_at: endsAt.toISOString(),
    status: "booked",
    notes,
    client_message: clientMessage,
  });

  if (error) {
    redirectWithError(
      `/admin/clients/${clientId}?tab=setkani`,
      "Termín se nepodařilo uložit."
    );
  }

  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin/calendar");
}

export async function updateMeetingEvent(
  clientId: string,
  eventId: string,
  formData: FormData
) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const date = String(formData.get("date") ?? "");
  const startTime = String(formData.get("startTime") ?? "");
  const endTime = String(formData.get("endTime") ?? "");
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const clientMessage = String(formData.get("clientMessage") ?? "").trim() || null;

  if (!date || !startTime || !endTime) {
    redirectWithError(`/admin/clients/${clientId}?tab=setkani`, "Vyplňte datum a čas.");
  }

  const startsAt = new Date(`${date}T${startTime}:00`);
  const endsAt = new Date(`${date}T${endTime}:00`);

  if (!(startsAt.getTime() < endsAt.getTime())) {
    redirectWithError(`/admin/clients/${clientId}?tab=setkani`, "Konec musí být po začátku.");
  }

  const { error } = await supabase
    .from("calendar_events")
    .update({
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      notes,
      client_message: clientMessage,
    })
    .eq("id", eventId)
    .eq("client_id", clientId)
    .eq("provider_id", provider.id);

  if (error) {
    redirectWithError(
      `/admin/clients/${clientId}?tab=setkani`,
      "Termín se nepodařilo uložit."
    );
  }

  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin/calendar");
}

export async function deleteMeetingEvent(
  clientId: string,
  eventId: string
) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const { error } = await supabase
    .from("calendar_events")
    .delete()
    .eq("id", eventId)
    .eq("client_id", clientId)
    .eq("provider_id", provider.id);

  if (error) {
    redirectWithError(
      `/admin/clients/${clientId}?tab=setkani`,
      "Termín se nepodařilo smazat."
    );
  }

  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin/calendar");
}
