"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getProviderContext } from "@/lib/auth/get-current-provider";
import { redirectWithError } from "@/lib/redirect-with-error";

export async function createEvent(formData: FormData) {
  const { provider, supabase } = await getProviderContext();

  const week = String(formData.get("week") ?? "");
  const date = String(formData.get("date") ?? "");
  const startTime = String(formData.get("startTime") ?? "");
  const endTime = String(formData.get("endTime") ?? "");
  const assignmentSelection = String(formData.get("assignmentId") ?? "");

  if (!date || !startTime || !endTime) {
    redirectWithError(`/admin/calendar?week=${week}`, "Vyplňte datum a čas.");
  }

  const startsAt = new Date(`${date}T${startTime}:00`);
  const endsAt = new Date(`${date}T${endTime}:00`);

  if (!(startsAt.getTime() < endsAt.getTime())) {
    redirectWithError(`/admin/calendar?week=${week}`, "Konec musí být po začátku.");
  }

  let clientId: string | null = null;
  let serviceTypeId: string | null = null;
  let assignmentId: string | null = null;

  if (assignmentSelection && assignmentSelection !== "block") {
    const { data: assignment } = await supabase
      .from("client_service_assignments")
      .select("id, clientId:client_id, serviceTypeId:service_type_id")
      .eq("id", assignmentSelection)
      .eq("provider_id", provider.id)
      .maybeSingle();

    if (!assignment) {
      redirectWithError(`/admin/calendar?week=${week}`, "Neplatná služba klienta.");
    }

    clientId = assignment.clientId;
    serviceTypeId = assignment.serviceTypeId;
    assignmentId = assignment.id;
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
    redirectWithError(`/admin/calendar?week=${week}`, "Událost se nepodařilo uložit.");
  }

  revalidatePath("/admin/calendar");
  revalidatePath("/admin");
  redirect(`/admin/calendar?week=${week}`);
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

  if (!date || !startTime || !endTime) {
    redirectWithError("/admin/calendar", "Vyplňte datum a čas.");
  }

  const startsAt = new Date(`${date}T${startTime}:00`);
  const endsAt = new Date(`${date}T${endTime}:00`);

  if (!(startsAt.getTime() < endsAt.getTime())) {
    redirectWithError("/admin/calendar", "Konec musí být po začátku.");
  }

  const { error } = await supabase
    .from("calendar_events")
    .update({
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      notes,
    })
    .eq("id", eventId);

  if (error) {
    redirectWithError("/admin/calendar", "Událost se nepodařilo uložit.");
  }

  revalidatePath("/admin/calendar");
  revalidatePath("/admin");
}

export async function deleteEvent(eventId: string, _formData: FormData) {
  const { provider, supabase } = await getProviderContext();

  const { error } = await supabase
    .from("calendar_events")
    .delete()
    .eq("id", eventId)
    .eq("provider_id", provider.id);

  if (error) {
    redirectWithError("/admin/calendar", "Událost se nepodařilo smazat.");
  }

  revalidatePath("/admin/calendar");
  revalidatePath("/admin");
}

function timeToMinutes(value: string) {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + (m ?? 0);
}

const AVAILABILITY_CATEGORIES = ["trenink", "vyziva", "regenerace"] as const;

export async function addAvailabilityWindow(formData: FormData) {
  const { provider, supabase } = await getProviderContext();

  const weekday = Number(formData.get("weekday"));
  const startTime = String(formData.get("startTime") ?? "");
  const endTime = String(formData.get("endTime") ?? "");
  const categories = formData
    .getAll("categories")
    .map(String)
    .filter((value): value is (typeof AVAILABILITY_CATEGORIES)[number] =>
      (AVAILABILITY_CATEGORIES as readonly string[]).includes(value)
    );

  if (
    !Number.isInteger(weekday) ||
    weekday < 0 ||
    weekday > 6 ||
    !startTime ||
    !endTime ||
    timeToMinutes(startTime) >= timeToMinutes(endTime)
  ) {
    redirectWithError("/admin/calendar", "Konec musí být po začátku.");
  }

  if (categories.length === 0) {
    redirectWithError("/admin/calendar", "Vyber, na co blok platí.");
  }

  const { error } = await supabase.from("availability_windows").insert({
    provider_id: provider.id,
    weekday,
    start_time: startTime,
    end_time: endTime,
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
