"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getProviderContext } from "@/lib/auth/get-current-provider";
import { isValidDateString, todayDateString } from "@/lib/date";
import { schedulePaymentReceivedEmail } from "@/lib/email/admin-events";
import { redirectWithError } from "@/lib/redirect-with-error";
import { createClient } from "@/lib/supabase/server";

const LECTURE_TYPES = ["prednaska", "workshop"] as const;

function isLectureType(value: string): value is (typeof LECTURE_TYPES)[number] {
  return (LECTURE_TYPES as readonly string[]).includes(value);
}

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

// Every photo goes under a fresh random key, never the original filename —
// sidesteps path-sanitization entirely and means "replace the photo" is
// just "upload new, best-effort delete old" (see deletePhotoBestEffort),
// not an update-in-place.
async function uploadPhoto(supabase: SupabaseClient, file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from("lecture-photos")
    .upload(path, file, { contentType: file.type });
  if (error) throw error;

  const { data } = supabase.storage.from("lecture-photos").getPublicUrl(path);
  return data.publicUrl;
}

// A storage hiccup here should never block a lecture update/delete from
// succeeding — an orphaned object is a harmless cost, a failed delete/update
// because Storage was briefly unavailable would be a much worse regression.
async function deletePhotoBestEffort(supabase: SupabaseClient, imageUrl: string | null) {
  if (!imageUrl) return;
  const path = imageUrl.split("/object/public/lecture-photos/")[1];
  if (!path) return;
  try {
    await supabase.storage.from("lecture-photos").remove([path]);
  } catch (error) {
    console.error("Failed to delete old lecture photo:", error);
  }
}

// Shared validation for create + update — the caller decides where to
// redirect on failure (the two forms live at different URLs), so this just
// returns an error string instead of redirecting itself.
function readLectureFields(formData: FormData) {
  const type = String(formData.get("type") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const takeaways = String(formData.get("takeaways") ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const date = String(formData.get("date") ?? "");
  const startTime = String(formData.get("startTime") ?? "");
  const endTime = String(formData.get("endTime") ?? "");
  const priceInput = String(formData.get("priceCzk") ?? "").trim();
  const isPublished = formData.get("isPublished") === "on";

  if (!isLectureType(type) || !title || !location || !date || !startTime) {
    return { ok: false as const, error: "Vyplňte typ, název, místo, datum a čas začátku." };
  }

  const startsAt = new Date(`${date}T${startTime}:00`);
  const endsAt = endTime ? new Date(`${date}T${endTime}:00`) : null;
  if (endsAt && endsAt.getTime() <= startsAt.getTime()) {
    return { ok: false as const, error: "Konec musí být po začátku." };
  }

  let priceCents: number | null = null;
  if (priceInput) {
    const priceCzk = Number(priceInput.replace(",", "."));
    if (!Number.isFinite(priceCzk) || priceCzk < 0) {
      return { ok: false as const, error: "Neplatná cena." };
    }
    priceCents = Math.round(priceCzk * 100);
  }

  return {
    ok: true as const,
    fields: {
      type,
      title,
      location,
      description,
      takeaways,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt ? endsAt.toISOString() : null,
      price_cents: priceCents,
      is_published: isPublished,
    },
  };
}

function revalidateLecturePages(lectureId?: string) {
  revalidatePath("/admin/lectures");
  if (lectureId) revalidatePath(`/admin/lectures/${lectureId}`);
  // Public homepage + client dashboard both show published lectures.
  revalidatePath("/");
  revalidatePath("/client");
}

export async function createLecture(formData: FormData) {
  const { provider, supabase } = await getProviderContext();

  const parsed = readLectureFields(formData);
  if (!parsed.ok) {
    redirectWithError("/admin/lectures/new", parsed.error);
  }

  let imageUrl: string | null = null;
  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    imageUrl = await uploadPhoto(supabase, photo);
  }

  const { error } = await supabase.from("lectures").insert({
    provider_id: provider.id,
    ...parsed.fields,
    image_url: imageUrl,
  });

  if (error) {
    redirectWithError("/admin/lectures/new", "Přednášku se nepodařilo uložit.");
  }

  revalidateLecturePages();
  redirect("/admin/lectures");
}

export async function updateLecture(lectureId: string, formData: FormData) {
  const { provider, supabase } = await getProviderContext();

  const { data: existing } = await supabase
    .from("lectures")
    .select("imageUrl:image_url")
    .eq("id", lectureId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!existing) redirect("/admin/lectures");

  const parsed = readLectureFields(formData);
  if (!parsed.ok) {
    redirectWithError(`/admin/lectures/${lectureId}`, parsed.error);
  }

  let imageUrl = existing.imageUrl;
  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    imageUrl = await uploadPhoto(supabase, photo);
    await deletePhotoBestEffort(supabase, existing.imageUrl);
  }

  const { error } = await supabase
    .from("lectures")
    .update({ ...parsed.fields, image_url: imageUrl })
    .eq("id", lectureId);

  if (error) {
    redirectWithError(`/admin/lectures/${lectureId}`, "Přednášku se nepodařilo uložit.");
  }

  revalidateLecturePages(lectureId);
  redirect("/admin/lectures");
}

// Manual registration, admin side — either an existing client (picked via
// combobox, clientId set) or a walk-in/phone signup (name+email, find or
// create by email, same idea as the public register_for_lecture() RPC
// (0035) but without that RPC's "must be published / not started yet"
// guardrails, which don't make sense for an admin adding someone by hand.
export async function registerClientForLecture(
  lectureId: string,
  formData: FormData
) {
  const { provider, supabase } = await getProviderContext();

  const { data: lecture } = await supabase
    .from("lectures")
    .select("id")
    .eq("id", lectureId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!lecture) redirect("/admin/lectures");

  let clientId = String(formData.get("clientId") ?? "").trim() || null;

  if (!clientId) {
    const name = String(formData.get("newName") ?? "").trim();
    const email = String(formData.get("newEmail") ?? "").trim();
    const phone = String(formData.get("newPhone") ?? "").trim() || null;

    if (!name || !email) {
      redirectWithError(
        `/admin/lectures/${lectureId}`,
        "Vyber existujícího klienta, nebo vyplň jméno a e-mail nového účastníka."
      );
    }

    const { data: existingClient } = await supabase
      .from("clients")
      .select("id")
      .eq("provider_id", provider.id)
      .eq("email", email)
      .maybeSingle();

    if (existingClient) {
      clientId = existingClient.id;
    } else {
      const { data: newClient, error: clientError } = await supabase
        .from("clients")
        .insert({ provider_id: provider.id, name, email, phone })
        .select("id")
        .single();

      if (clientError || !newClient) {
        redirectWithError(
          `/admin/lectures/${lectureId}`,
          clientError?.code === "23505"
            ? "Klient s tímto e-mailem už existuje pod jinou přednáškou."
            : "Účastníka se nepodařilo přidat."
        );
      }
      clientId = newClient.id;
    }
  }

  const { error } = await supabase
    .from("lecture_registrations")
    .insert({ lecture_id: lectureId, client_id: clientId });

  if (error) {
    redirectWithError(
      `/admin/lectures/${lectureId}`,
      error.code === "23505"
        ? "Tento klient je už přihlášený."
        : "Účastníka se nepodařilo přidat."
    );
  }

  revalidatePath(`/admin/lectures/${lectureId}`);
}

// Real bank-transfer confirmation (RecordPaymentDialog, reused as-is) for
// a paid lecture — mirrors recordManualPayment (admin/clients/actions.ts)
// exactly, just against lecture_registrations instead of
// client_service_assignments. See 0099's own comment for why there's no
// RPC here: the client side only ever displayed a QR, never wrote
// anything, so the provider's own insert/update is the entire flow.
export async function recordLecturePayment(
  registrationId: string,
  formData: FormData
) {
  const { provider, supabase } = await getProviderContext();

  const { data: registration } = await supabase
    .from("lecture_registrations")
    .select("lectureId:lecture_id, clientId:client_id, lecture:lectures!inner ( providerId:provider_id, title )")
    .eq("id", registrationId)
    .maybeSingle<{ lectureId: string; clientId: string; lecture: { providerId: string; title: string } }>();

  if (!registration || registration.lecture.providerId !== provider.id) {
    redirect("/admin/lectures");
  }

  const amountKc = Number(formData.get("amountKc"));
  if (!Number.isFinite(amountKc) || amountKc <= 0) {
    redirectWithError(`/admin/lectures/${registration.lectureId}`, "Vyplňte platnou částku.");
  }
  const amountCents = Math.round(amountKc * 100);

  const paidAtDateRaw = String(formData.get("paidAtDate") ?? "");
  const paidAtDate = isValidDateString(paidAtDateRaw) ? paidAtDateRaw : todayDateString();
  const paidAt = new Date(`${paidAtDate}T12:00:00`).toISOString();

  const { error } = await supabase.from("payments").insert({
    lecture_registration_id: registrationId,
    amount_cents: amountCents,
    currency: "CZK",
    status: "succeeded",
    is_mock: false,
    paid_at: paidAt,
  });

  if (error) {
    redirectWithError(`/admin/lectures/${registration.lectureId}`, "Platbu se nepodařilo zaznamenat.");
  }

  const { error: updateError } = await supabase
    .from("lecture_registrations")
    .update({ paid_at: paidAt })
    .eq("id", registrationId);

  if (updateError) {
    redirectWithError(
      `/admin/lectures/${registration.lectureId}`,
      "Platba byla zaznamenána, ale stav se nepodařilo aktualizovat."
    );
  }

  await schedulePaymentReceivedEmail(supabase, {
    clientId: registration.clientId,
    what: registration.lecture.title,
    amountCents,
  });

  revalidatePath(`/admin/lectures/${registration.lectureId}`);
}

export async function unregisterClientFromLecture(
  lectureId: string,
  clientId: string
) {
  const { provider, supabase } = await getProviderContext();

  const { data: lecture } = await supabase
    .from("lectures")
    .select("id")
    .eq("id", lectureId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!lecture) redirect("/admin/lectures");

  const { error } = await supabase
    .from("lecture_registrations")
    .delete()
    .eq("lecture_id", lectureId)
    .eq("client_id", clientId);

  if (error) {
    redirectWithError(`/admin/lectures/${lectureId}`, "Účastníka se nepodařilo odhlásit.");
  }

  revalidatePath(`/admin/lectures/${lectureId}`);
}

export async function deleteLecture(lectureId: string, _formData: FormData) {
  const { provider, supabase } = await getProviderContext();

  const { data: existing } = await supabase
    .from("lectures")
    .select("imageUrl:image_url")
    .eq("id", lectureId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  const { error } = await supabase
    .from("lectures")
    .delete()
    .eq("id", lectureId)
    .eq("provider_id", provider.id);

  if (error) {
    redirectWithError(`/admin/lectures/${lectureId}`, "Přednášku se nepodařilo smazat.");
  }

  if (existing) await deletePhotoBestEffort(supabase, existing.imageUrl);

  revalidateLecturePages();
  redirect("/admin/lectures");
}
