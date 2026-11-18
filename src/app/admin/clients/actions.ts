"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";

import { getProviderContext } from "@/lib/auth/get-current-provider";
import { isValidDateString, todayDateString } from "@/lib/date";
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
import {
  eventEmailContext,
  scheduleCancelledEmail,
  scheduleMovedEmail,
  schedulePaymentReceivedEmail,
} from "@/lib/email/admin-events";
import { sendEmail } from "@/lib/email/send";
import { planReadyEmail } from "@/lib/email/templates";
import { duplicateTrainingPlan } from "@/lib/db/mutations/training";
import { validUntilFromToday } from "@/lib/packages";
import { redirectWithError } from "@/lib/redirect-with-error";
import { usableSalutation } from "@/lib/salutation";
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
      "Zadané jméno se neshoduje, klient nebyl smazán."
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
// Returns a result instead of redirecting on the recoverable paths (unlike
// most actions in this file) — InviteClientButton needs to tell a first
// invite from a second one apart to show the right confirmation, and a
// plain redirect-with-query-param can't carry that; it also can't survive a
// page reload, which is exactly what let the button get clicked 2-3 times
// in a row with no visible change. invited_at (clients.invitedAt) is what
// actually persists "already sent" across reloads — authUserId alone only
// fills in once the client finishes signing up, which can be days later.
// `salutation` is the oslovení the admin confirmed in the invite dialog,
// the first name in the vocative („Jano“): saved on the client (every later
// e-mail greets with it, see lib/salutation.ts) and handed to the invite
// template as user metadata ({{ .Data.salutation }}). Empty = „Ahoj,“.
export async function inviteClient(clientId: string, salutation: string) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const { data: client } = await supabase
    .from("clients")
    .select("email, authUserId:auth_user_id")
    .eq("id", clientId)
    .maybeSingle();

  if (!client) redirect("/admin/clients");
  if (client.authUserId) {
    return { ok: false as const, error: "Tenhle klient už je v klientské zóně." };
  }

  const cleanSalutation = usableSalutation(salutation);
  await supabase.from("clients").update({ salutation: cleanSalutation }).eq("id", clientId);

  const admin = createAdminClient();
  const { data: invited, error } = await admin.auth.admin.inviteUserByEmail(client.email, {
    data: { salutation: cleanSalutation },
  });

  if (error) {
    return {
      ok: false as const,
      error:
        error.code === "email_exists"
          ? "Tento e-mail už má Supabase Auth účet (možná od jiné role)."
          : "Pozvánku se nepodařilo odeslat.",
    };
  }

  // A re-send to a still-unconfirmed user may keep the metadata stored by
  // the first invite, so a corrected oslovení is also written onto the auth
  // user explicitly — guaranteed to apply from the next send on.
  if (invited.user && invited.user.user_metadata?.salutation !== cleanSalutation) {
    await admin.auth.admin.updateUserById(invited.user.id, {
      user_metadata: { ...invited.user.user_metadata, salutation: cleanSalutation },
    });
  }

  const invitedAt = new Date().toISOString();
  await supabase.from("clients").update({ invited_at: invitedAt }).eq("id", clientId);

  revalidatePath(`/admin/clients/${clientId}`);
  return { ok: true as const, invitedAt };
}

export async function createAssignment(clientId: string, formData: FormData) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const serviceTypeId = String(formData.get("serviceTypeId") ?? "");
  if (!serviceTypeId) redirect(`/admin/clients/${clientId}`);

  const { data: service } = await supabase
    .from("service_types")
    .select("priceCents:price_cents")
    .eq("id", serviceTypeId)
    .maybeSingle();

  if (!service) redirect(`/admin/clients/${clientId}`);

  // Optional package size: units = počet konzultací/tréninků, price = cena
  // za celý balíček. Balíček ze service_packages (editovatelné v
  // /admin/services) dostane cenu se slevou a platnost sám; jinak jednotková
  // cena × počet a bez platnosti. Obojí jde ve formuláři přepsat ručně.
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

  const { data: catalogPackage } = units
    ? await supabase
        .from("service_packages")
        .select("priceCents:price_cents, validMonths:valid_months")
        .eq("service_type_id", serviceTypeId)
        .eq("units", units)
        .maybeSingle<{ priceCents: number; validMonths: number }>()
    : { data: null };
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
    link: "/client/trenink?tab=plany",
  });

  revalidatePath(`/admin/clients/${assignment.clientId}`);
  redirect(`/admin/clients/${assignment.clientId}/training-plans/${plan.id}`);
}

// Fills a booked osobní trénink with content: an independent copy of one of
// this client's past trainings or of a plán (duplicateTrainingPlan copies
// cviky/série, never the logged sets), linked via
// calendar_events.training_plan_id. Replacing existing content deletes the
// old copy, logged sets included (the dialog asks first). Returns the new
// copy's id so the dialog can open it in the editor.
export async function copyTrainingContent(
  clientId: string,
  eventId: string,
  sourcePlanId: string
) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const { data: event } = await supabase
    .from("calendar_events")
    .select("assignmentId:assignment_id, trainingPlanId:training_plan_id")
    .eq("id", eventId)
    .eq("client_id", clientId)
    .maybeSingle<{ assignmentId: string | null; trainingPlanId: string | null }>();
  if (!event?.assignmentId) {
    return { ok: false as const, error: "Trénink nebyl nalezen." };
  }

  // The source has to be this client's own training or plán.
  const { data: source } = await supabase
    .from("training_plans")
    .select("assignment:client_service_assignments ( clientId:client_id )")
    .eq("id", sourcePlanId)
    .maybeSingle<{ assignment: { clientId: string } | null }>();
  if (source?.assignment?.clientId !== clientId) {
    return { ok: false as const, error: "Zdroj nebyl nalezen." };
  }

  let newPlanId: string;
  try {
    newPlanId = await duplicateTrainingPlan(supabase, sourcePlanId, event.assignmentId);
  } catch (copyError) {
    console.error("copyTrainingContent failed:", copyError);
    return { ok: false as const, error: "Trénink se nepodařilo zkopírovat." };
  }

  const { error } = await supabase
    .from("calendar_events")
    .update({ training_plan_id: newPlanId })
    .eq("id", eventId);
  if (error) {
    await supabase.from("training_plans").delete().eq("id", newPlanId);
    return { ok: false as const, error: "Trénink se nepodařilo uložit." };
  }

  if (event.trainingPlanId) {
    await supabase.from("training_plans").delete().eq("id", event.trainingPlanId);
  }

  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/client", "layout");
  return { ok: true as const, planId: newPlanId };
}

// A booked osobní trénink filled from scratch instead of copied. A
// training's content is told apart from a plán by source_plan_id being set
// (plán lists filter on it being null), so a from-scratch training points
// at itself, which keeps every "this is a training, not a plán" rule
// (client's Moje plány, the "naposledy" mini-log) working unchanged.
export async function createBlankTraining(clientId: string, eventId: string) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const { data: event } = await supabase
    .from("calendar_events")
    .select("assignmentId:assignment_id, trainingPlanId:training_plan_id")
    .eq("id", eventId)
    .eq("client_id", clientId)
    .maybeSingle<{ assignmentId: string | null; trainingPlanId: string | null }>();
  if (!event?.assignmentId) {
    return { ok: false as const, error: "Trénink nebyl nalezen." };
  }

  const { data: plan, error: planError } = await supabase
    .from("training_plans")
    .insert({ assignment_id: event.assignmentId, title: "Trénink" })
    .select("id")
    .single<{ id: string }>();
  if (planError || !plan) {
    return { ok: false as const, error: "Trénink se nepodařilo vytvořit." };
  }

  const [{ error: selfError }, { error: dayError }] = await Promise.all([
    supabase.from("training_plans").update({ source_plan_id: plan.id }).eq("id", plan.id),
    // Every exercise hangs off a day, see createTrainingPlan.
    supabase
      .from("training_plan_days")
      .insert({ plan_id: plan.id, assignment_id: event.assignmentId, name: "Trénink" }),
  ]);
  const { error: linkError } =
    selfError || dayError
      ? { error: selfError ?? dayError }
      : await supabase.from("calendar_events").update({ training_plan_id: plan.id }).eq("id", eventId);
  if (linkError) {
    await supabase.from("training_plans").delete().eq("id", plan.id);
    return { ok: false as const, error: "Trénink se nepodařilo vytvořit." };
  }

  if (event.trainingPlanId) {
    await supabase.from("training_plans").delete().eq("id", event.trainingPlanId);
  }

  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/client", "layout");
  return { ok: true as const, planId: plan.id };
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
// same end state confirm_mock_payment() used to reach for the client-
// checkout path (drizzle/0026, now retired — see Wave 1 of the QR payment
// work). payments_insert_provider / payments_update_provider (also from
// 0026) already grant this — no new migration needed.
export async function recordManualPayment(
  assignmentId: string,
  formData: FormData
) {
  const { provider, supabase } = await getProviderContext();

  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("clientId:client_id, currency, serviceType:service_types(name)")
    .eq("id", assignmentId)
    .eq("provider_id", provider.id)
    .maybeSingle<{ clientId: string; currency: string; serviceType: { name: string } | null }>();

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

  await schedulePaymentReceivedEmail(supabase, {
    clientId: assignment.clientId,
    what: assignment.serviceType?.name ?? "Služba",
    amountCents,
  });

  revalidatePath(`/admin/clients/${assignment.clientId}`);
  revalidatePath("/admin/payments");
  revalidatePath("/client", "layout");
}

// The free-assignment counterpart to recordManualPayment above — a 0 Kč
// service (e.g. "Úvodní setkání") still shows up in Objednávky as pending
// (price_cents isn't null, just 0) until something clears paid_at, but
// there's no real payment to log and RecordPaymentDialog refuses an amount
// of 0 anyway. One click, no amount/date to fill in.
export async function confirmFreeOrder(assignmentId: string) {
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
    .update({ paid_at: new Date().toISOString() })
    .eq("id", assignmentId);

  if (error) redirectWithError(`/admin/clients/${assignment.clientId}`, "Nepodařilo se potvrdit.");

  revalidatePath(`/admin/clients/${assignment.clientId}`);
  revalidatePath("/admin/payments");
  revalidatePath("/admin", "layout");
}

// Confirms a booking made through createClientBooking (client/actions.ts)
// once the trainer actually sees the QR transfer land — the deposit/full
// price flagged on calendar_events.deposit_amount_cents, same manual
// "I saw it, I'm confirming it" step recordManualPayment already does for
// assignment-level payments. Doesn't touch client_service_assignments.paid_at
// — a booking can ride on an assignment that's covered a different way
// (a balíček unit), and this is the booking's own confirmation, not that one's.
export async function confirmBookingPayment(clientId: string, eventId: string) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const { data: event } = await supabase
    .from("calendar_events")
    .select(
      "assignmentId:assignment_id, depositAmountCents:deposit_amount_cents, startsAt:starts_at, serviceType:service_types(name)"
    )
    .eq("id", eventId)
    .eq("client_id", clientId)
    .eq("provider_id", provider.id)
    .not("deposit_amount_cents", "is", null)
    .is("paid_at", null)
    .maybeSingle<{
      assignmentId: string | null;
      depositAmountCents: number;
      startsAt: string;
      serviceType: { name: string } | null;
    }>();

  if (!event) {
    redirectWithError(`/admin/clients/${clientId}?tab=setkani`, "Platbu se nepodařilo potvrdit.");
  }

  const { error } = await supabase
    .from("calendar_events")
    .update({ paid_at: new Date().toISOString() })
    .eq("id", eventId);

  if (error) {
    redirectWithError(`/admin/clients/${clientId}?tab=setkani`, "Platbu se nepodařilo potvrdit.");
  }

  // Same single money ledger every other confirmed payment lands in
  // (recordManualPayment above) — a QR-confirmed booking shouldn't be
  // invisible to "Přijato tento měsíc"/"Celkem přijato" just because it
  // came in through Objednávky instead of there. The assignment this
  // booking rode on (see createClientBooking, client/actions.ts) is only
  // ever unconfirmed here in the first place when it wasn't already paid
  // some other way, so it's always safe to settle it now too.
  if (event?.assignmentId) {
    const { data: assignment } = await supabase
      .from("client_service_assignments")
      .select("currency")
      .eq("id", event.assignmentId)
      .maybeSingle<{ currency: string }>();

    await supabase.from("payments").insert({
      assignment_id: event.assignmentId,
      amount_cents: event.depositAmountCents,
      currency: assignment?.currency ?? "CZK",
      status: "succeeded",
      is_mock: false,
      paid_at: new Date().toISOString(),
    });

    await supabase
      .from("client_service_assignments")
      .update({ paid_at: new Date().toISOString() })
      .eq("id", event.assignmentId)
      .is("paid_at", null);
  }

  if (event) {
    await schedulePaymentReceivedEmail(supabase, {
      clientId,
      what: event.serviceType?.name ?? "Rezervace",
      amountCents: event.depositAmountCents,
      startsAt: new Date(event.startsAt),
    });
  }

  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin");
  revalidatePath("/admin/payments");
  revalidatePath("/client", "layout");
}

// A plán bought from the public website (create_public_order, 0096
// migration) is really two rows — the plan assignment itself, and the
// Konzultace assignment+event it needed, linked via linked_order_id (points
// from the Konzultace side back to the plan) — but one payment, since the
// website showed one combined QR for the whole thing. Same ledger write as
// recordManualPayment above, plus settling the linked pair so neither the
// Konzultace assignment nor its calendar_event is left looking unpaid for
// something nobody owes anything more on.
export async function confirmPublicOrder(assignmentId: string, formData: FormData) {
  const { provider, supabase } = await getProviderContext();

  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("clientId:client_id, currency, serviceType:service_types(name)")
    .eq("id", assignmentId)
    .eq("provider_id", provider.id)
    .maybeSingle<{ clientId: string; currency: string; serviceType: { name: string } | null }>();

  if (!assignment) redirect("/admin/clients");

  const amountKc = Number(formData.get("amountKc"));
  if (!Number.isFinite(amountKc) || amountKc <= 0) {
    redirectWithError(`/admin/clients/${assignment.clientId}`, "Vyplňte platnou částku.");
  }
  const amountCents = Math.round(amountKc * 100);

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
    redirectWithError(`/admin/clients/${assignment.clientId}`, "Platbu se nepodařilo zaznamenat.");
  }

  await supabase
    .from("client_service_assignments")
    .update({ paid_at: paidAt })
    .eq("id", assignmentId);

  const { data: linked } = await supabase
    .from("client_service_assignments")
    .select("id")
    .eq("linked_order_id", assignmentId)
    .maybeSingle<{ id: string }>();

  if (linked) {
    await supabase
      .from("client_service_assignments")
      .update({ paid_at: paidAt })
      .eq("id", linked.id);
    await supabase
      .from("calendar_events")
      .update({ paid_at: paidAt })
      .eq("assignment_id", linked.id);
  }

  await schedulePaymentReceivedEmail(supabase, {
    clientId: assignment.clientId,
    what: assignment.serviceType?.name ?? "Objednávka",
    amountCents,
  });

  revalidatePath(`/admin/clients/${assignment.clientId}`);
  revalidatePath("/admin/payments");
  revalidatePath("/admin");
  revalidatePath("/client", "layout");
}

// Ticked once the trainer has actually sent the money back for a cancelled
// booking (refund_cents set by cancelMyBooking, client/actions.ts) — the
// transfer itself stays manual (no payment gateway to automate it), this is
// just "done, stop reminding me" for the dashboard's attention feed.
export async function resolveBookingRefund(clientId: string, eventId: string) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const { error } = await supabase
    .from("calendar_events")
    .update({ refund_resolved_at: new Date().toISOString() })
    .eq("id", eventId)
    .eq("client_id", clientId)
    .eq("provider_id", provider.id)
    .not("refund_cents", "is", null)
    .is("refund_resolved_at", null);

  if (error) {
    redirectWithError(`/admin/clients/${clientId}?tab=setkani`, "Nepodařilo se potvrdit vrácení.");
  }

  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin");
  revalidatePath("/admin/payments");
}

// Dismisses the dashboard's "Vstupní dotazník odeslán" item for this
// client — the one "Vyžaduje pozornost" entry with no state change that
// naturally resolves it (an unpaid booking clears itself once it's paid;
// a submitted intake just stays submitted), so it needs an explicit
// "Hotovo". getRecentClientIntakes (admin-dashboard.ts) compares this
// against submitted_by_client_at itself, not just a null check — a later
// resubmission is a fresh signal and reappears on its own.
export async function acknowledgeClientIntake(clientId: string) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const { error } = await supabase
    .from("client_anamnesis")
    .update({ intake_acknowledged_at: new Date().toISOString() })
    .eq("client_id", clientId);

  if (error) {
    redirectWithError("/admin", "Nepodařilo se odkliknout vstupní anamnézu.");
  }

  // "layout" so the sidebar badge (computed in admin/layout.tsx, wraps
  // every admin page) drops this one too, not just the dashboard's own list.
  revalidatePath("/admin", "layout");
}

// Dismisses the dashboard's "Založil/a si přístup" item — same shape as
// acknowledgeClientIntake just above, but on clients.self_claim_acknowledged_at
// directly (getRecentSelfClaims, admin-dashboard.ts) instead of a separate
// child table, since the signal itself lives on the client row already.
export async function acknowledgeSelfClaim(clientId: string) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const { error } = await supabase
    .from("clients")
    .update({ self_claim_acknowledged_at: new Date().toISOString() })
    .eq("id", clientId);

  if (error) {
    redirectWithError("/admin", "Nepodařilo se odkliknout.");
  }

  revalidatePath("/admin", "layout");
}

// Dismisses the dashboard's "Nová rezervace zdarma" item (getFreeBookings,
// admin-dashboard.ts) — scoped by provider_id directly (not
// assertOwnsClient, which needs a clientId this action never takes) since
// the row itself already carries that ownership.
export async function acknowledgeFreeBooking(eventId: string) {
  const { provider, supabase } = await getProviderContext();

  const { error } = await supabase
    .from("calendar_events")
    .update({ free_booking_acked_at: new Date().toISOString() })
    .eq("id", eventId)
    .eq("provider_id", provider.id);

  if (error) {
    redirectWithError("/admin", "Nepodařilo se odkliknout.");
  }

  revalidatePath("/admin", "layout");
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

  const before = await eventEmailContext(supabase, eventId);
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

  scheduleMovedEmail(before, startsAt);
  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin/calendar");
}

export async function deleteMeetingEvent(
  clientId: string,
  eventId: string
) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const before = await eventEmailContext(supabase, eventId);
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

  scheduleCancelledEmail(before);
  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin/calendar");
}

// "Plán je hotový, dát vědět" in the plan editors: a plan exists (and is
// visible to the client) from the moment it's created, usually still
// empty, so the e-mail goes out only when Martin says it's ready.
export async function notifyPlanReady(
  clientId: string,
  kind: "nutrition" | "training",
  planId: string
) {
  const { provider, supabase } = await getProviderContext();
  await assertOwnsClient(supabase, clientId, provider.id);

  const { data: client } = await supabase
    .from("clients")
    .select("email, salutation")
    .eq("id", clientId)
    .maybeSingle<{ email: string; salutation: string | null }>();
  if (!client?.email) return { ok: false as const, error: "Klient nemá e-mail." };

  let title = "Výživový plán";
  let path = "/client";
  if (kind === "nutrition") {
    const { data: plan } = await supabase
      .from("nutrition_plans")
      .select("assignmentId:assignment_id")
      .eq("id", planId)
      .maybeSingle<{ assignmentId: string }>();
    if (!plan) return { ok: false as const, error: "Plán se nepodařilo najít." };
    path = `/client/plan/${plan.assignmentId}`;
  } else {
    const { data: plan } = await supabase
      .from("training_plans")
      .select("title")
      .eq("id", planId)
      .maybeSingle<{ title: string }>();
    if (!plan) return { ok: false as const, error: "Plán se nepodařilo najít." };
    title = plan.title;
    path = "/client/trenink?tab=plany";
  }

  const email = planReadyEmail({ to: client.email, salutation: client.salutation, kind, title, path });
  after(() => sendEmail(email));
  return { ok: true as const };
}
