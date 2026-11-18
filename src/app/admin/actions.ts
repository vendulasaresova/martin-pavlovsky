"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getProviderContext } from "@/lib/auth/get-current-provider";
import { eventEmailContext, scheduleCancelledEmail, scheduleMovedEmail } from "@/lib/email/admin-events";
import { isValidDateString, shiftDateString, todayDateString } from "@/lib/date";
import { redirectWithError } from "@/lib/redirect-with-error";

export async function createEvent(formData: FormData) {
  const { provider, supabase } = await getProviderContext();

  const windowStart = String(formData.get("start") ?? "");
  const date = String(formData.get("date") ?? "");
  const startTime = String(formData.get("startTime") ?? "");
  const endTime = String(formData.get("endTime") ?? "");
  const clientIdInput = String(formData.get("clientId") ?? "");
  const category = String(formData.get("category") ?? "");

  if (!date || !startTime || !endTime) {
    redirectWithError(`/admin/calendar?start=${windowStart}`, "Vyplňte datum a čas.");
  }

  const startsAt = new Date(`${date}T${startTime}:00`);
  const endsAt = new Date(`${date}T${endTime}:00`);

  if (!(startsAt.getTime() < endsAt.getTime())) {
    redirectWithError(`/admin/calendar?start=${windowStart}`, "Konec musí být po začátku.");
  }

  let clientId: string | null = null;
  let serviceTypeId: string | null = null;
  let assignmentId: string | null = null;

  if (clientIdInput && clientIdInput !== "block") {
    if (!category) {
      redirectWithError(`/admin/calendar?start=${windowStart}`, "Vyber kategorii služby.");
    }

    // The admin only picks a category (not a specific service) — resolve to
    // whichever of the client's active assignments matches it. Most clients
    // only have one service per category; with more than one, this just
    // takes the first, so the price/name shown on the client card may need
    // a manual fix-up if that's not the one they meant.
    const { data: assignments } = await supabase
      .from("client_service_assignments")
      .select("id, serviceTypeId:service_type_id, serviceType:service_types ( category )")
      .eq("client_id", clientIdInput)
      .eq("provider_id", provider.id)
      .eq("status", "active")
      .returns<
        {
          id: string;
          serviceTypeId: string;
          serviceType: { category: string } | null;
        }[]
      >();

    const match = (assignments ?? []).find(
      (a) => a.serviceType?.category === category
    );

    if (!match) {
      redirectWithError(
        `/admin/calendar?start=${windowStart}`,
        "Klient nemá aktivní službu v této kategorii."
      );
    }

    clientId = clientIdInput;
    serviceTypeId = match.serviceTypeId;
    assignmentId = match.id;
  }

  const { error } = await supabase.from("calendar_events").insert({
    provider_id: provider.id,
    client_id: clientId,
    service_type_id: serviceTypeId,
    assignment_id: assignmentId,
    starts_at: startsAt.toISOString(),
    ends_at: endsAt.toISOString(),
    status: assignmentId ? "booked" : "blocked",
  });

  if (error) {
    redirectWithError(`/admin/calendar?start=${windowStart}`, "Událost se nepodařilo uložit.");
  }

  revalidatePath("/admin/calendar");
  revalidatePath("/admin");
  redirect(`/admin/calendar?start=${windowStart}`);
}

export async function updateEvent(eventId: string, formData: FormData) {
  const { provider, supabase } = await getProviderContext();

  const { data: event } = await supabase
    .from("calendar_events")
    .select("id")
    .eq("id", eventId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!event) redirect("/admin/calendar");

  const date = String(formData.get("date") ?? "");
  const startTime = String(formData.get("startTime") ?? "");
  const endTime = String(formData.get("endTime") ?? "");
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const clientMessage = String(formData.get("clientMessage") ?? "").trim() || null;

  if (!date || !startTime || !endTime) {
    redirectWithError("/admin/calendar", "Vyplňte datum a čas.");
  }

  const startsAt = new Date(`${date}T${startTime}:00`);
  const endsAt = new Date(`${date}T${endTime}:00`);

  if (!(startsAt.getTime() < endsAt.getTime())) {
    redirectWithError("/admin/calendar", "Konec musí být po začátku.");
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
    .eq("id", eventId);

  if (error) {
    redirectWithError("/admin/calendar", "Událost se nepodařilo uložit.");
  }

  scheduleMovedEmail(before, startsAt);
  revalidatePath("/admin/calendar");
  revalidatePath("/admin");
}

export async function deleteEvent(eventId: string, _formData: FormData) {
  const { provider, supabase } = await getProviderContext();

  const before = await eventEmailContext(supabase, eventId);
  const { error } = await supabase
    .from("calendar_events")
    .delete()
    .eq("id", eventId)
    .eq("provider_id", provider.id);

  if (error) {
    redirectWithError("/admin/calendar", "Událost se nepodařilo smazat.");
  }

  scheduleCancelledEmail(before);
  revalidatePath("/admin/calendar");
  revalidatePath("/admin");
}

function timeToMinutes(value: string) {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + (m ?? 0);
}

const AVAILABILITY_CATEGORIES = ["trenink", "vyziva", "regenerace"] as const;
// "day" = every day; "1"–"4" = every N weeks on the picked weekday. Only
// read when the "Opakovat" checkbox is on — otherwise the block is a
// one-time occurrence and this doesn't apply.
const FREQUENCY_VALUES = ["day", "1", "2", "3", "4"] as const;

// The nearest date (today or later) that falls on `weekday` — the anchor
// slot matching steps forward from in exact 7-day multiples, so it has to
// actually land on the intended weekday, not just be "today".
function nextDateForWeekday(weekday: number): string {
  const start = todayDateString();
  const startWeekday = new Date(`${start}T00:00:00`).getDay();
  const diff = (weekday - startWeekday + 7) % 7;
  return shiftDateString(start, diff);
}

export async function addAvailabilityWindow(formData: FormData) {
  const { provider, supabase } = await getProviderContext();

  const startTime = String(formData.get("startTime") ?? "");
  const endTime = String(formData.get("endTime") ?? "");
  const categories = formData
    .getAll("categories")
    .map(String)
    .filter((value): value is (typeof AVAILABILITY_CATEGORIES)[number] =>
      (AVAILABILITY_CATEGORIES as readonly string[]).includes(value)
    );
  const repeats = formData.get("repeats") === "on";
  const frequency = repeats ? String(formData.get("frequency") ?? "1") : "1";
  const endDateInput = repeats ? String(formData.get("endDate") ?? "") : "";

  if (!startTime || !endTime || timeToMinutes(startTime) >= timeToMinutes(endTime)) {
    redirectWithError("/admin/calendar", "Konec musí být po začátku.");
  }

  if (categories.length === 0) {
    redirectWithError("/admin/calendar", "Vyber, na co blok platí.");
  }

  if (!(FREQUENCY_VALUES as readonly string[]).includes(frequency)) {
    redirectWithError("/admin/calendar", "Neplatná četnost opakování.");
  }

  // "day" blocks apply to every weekday, so the picked weekday only matters
  // otherwise — for "day" the anchor is simply today, and `weekday` is
  // stored purely for the admin panel's display grouping (see schema.ts).
  const recurrenceUnit = frequency === "day" ? "day" : "week";
  const intervalWeeks = frequency === "day" ? 1 : Number(frequency);

  // An explicit date (dragged straight from the calendar grid) always wins
  // over the weekday picker — it's the whole point of dragging a specific
  // day instead of using the Dostupnost panel's own weekday-only form.
  const explicitDate = String(formData.get("date") ?? "");

  let startDate: string;
  let weekday: number;
  if (explicitDate && isValidDateString(explicitDate)) {
    startDate = explicitDate;
    weekday = new Date(`${explicitDate}T00:00:00`).getDay();
  } else if (recurrenceUnit === "day") {
    startDate = todayDateString();
    weekday = new Date(`${startDate}T00:00:00`).getDay();
  } else {
    weekday = Number(formData.get("weekday"));
    if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
      redirectWithError("/admin/calendar", "Vyber den v týdnu.");
    }
    startDate = nextDateForWeekday(weekday);
  }

  if (endDateInput && endDateInput < startDate) {
    redirectWithError(
      "/admin/calendar",
      "Datum konce musí být až po začátku opakování."
    );
  }

  // Not repeating = a one-time block: endDate = startDate means only that
  // single occurrence matches (see get_public_available_slots' date-range
  // check), no separate "one-off" concept needed at the DB level.
  const endDate = repeats ? endDateInput || null : startDate;

  const { error } = await supabase.from("availability_windows").insert({
    provider_id: provider.id,
    weekday,
    start_time: startTime,
    end_time: endTime,
    start_date: startDate,
    recurrence_unit: recurrenceUnit,
    interval_weeks: intervalWeeks,
    end_date: endDate,
    categories,
  });

  if (error) {
    redirectWithError("/admin/calendar", "Blok se nepodařilo uložit.");
  }

  revalidatePath("/admin/calendar");
  revalidatePath("/");
}

export async function deleteAvailabilityWindow(id: string, _formData: FormData) {
  const { provider, supabase } = await getProviderContext();

  const { error } = await supabase
    .from("availability_windows")
    .delete()
    .eq("id", id)
    .eq("provider_id", provider.id);

  if (error) {
    redirectWithError("/admin/calendar", "Blok se nepodařilo smazat.");
  }

  revalidatePath("/admin/calendar");
  revalidatePath("/");
}
