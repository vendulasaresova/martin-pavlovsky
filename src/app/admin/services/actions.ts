"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

const CATEGORIES = ["trenink", "vyziva", "regenerace"] as const;
const MODES = ["cyclic", "reactive"] as const;

function isCategory(value: string): value is (typeof CATEGORIES)[number] {
  return (CATEGORIES as readonly string[]).includes(value);
}

function isMode(value: string): value is (typeof MODES)[number] {
  return (MODES as readonly string[]).includes(value);
}

// Kebab-case, diacritics stripped — service_types.slug has no in-app lookup
// use (grep confirms nothing reads it besides the uniqueness constraint
// itself), it just needs to be a stable, readable identifier, so deriving it
// from the name beats asking the admin to type one.
const DIACRITIC_MARKS = /[̀-ͯ]/g;

function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(DIACRITIC_MARKS, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parsePriceCents(formData: FormData): number | null {
  const priceKc = Number(formData.get("priceKc"));
  if (!Number.isFinite(priceKc) || priceKc <= 0) return null;
  return Math.round(priceKc * 100);
}

export async function createServiceType(formData: FormData) {
  const supabase = await createClient();

  const name = String(formData.get("name") ?? "").trim();
  const category = String(formData.get("category") ?? "");
  const mode = String(formData.get("mode") ?? "");
  const description = String(formData.get("description") ?? "").trim() || null;
  const priceCents = parsePriceCents(formData);

  if (!name || !isCategory(category) || !isMode(mode) || priceCents === null) {
    redirect(
      `/admin/services?error=${encodeURIComponent(
        "Vyplňte název, kategorii, typ a platnou cenu."
      )}`
    );
  }

  const { error } = await supabase.from("service_types").insert({
    slug: slugify(name),
    name,
    category,
    default_mode: mode,
    description,
    price_cents: priceCents,
  });

  if (error) {
    redirect(
      `/admin/services?error=${encodeURIComponent(
        error.code === "23505"
          ? "Služba s tímto názvem už existuje."
          : "Službu se nepodařilo uložit."
      )}`
    );
  }

  revalidatePath("/admin/services");
}

export async function updateServiceType(
  serviceTypeId: string,
  formData: FormData
) {
  const supabase = await createClient();

  const name = String(formData.get("name") ?? "").trim();
  const category = String(formData.get("category") ?? "");
  const mode = String(formData.get("mode") ?? "");
  const description = String(formData.get("description") ?? "").trim() || null;
  const priceCents = parsePriceCents(formData);

  if (!name || !isCategory(category) || !isMode(mode) || priceCents === null) {
    redirect(
      `/admin/services?error=${encodeURIComponent(
        "Vyplňte název, kategorii, typ a platnou cenu."
      )}`
    );
  }

  // Slug is deliberately left untouched on edit — it's just a stable
  // identifier, not shown or typed anywhere, so there's no reason for it to
  // shift under existing references every time someone tweaks the name.
  const { error } = await supabase
    .from("service_types")
    .update({
      name,
      category,
      default_mode: mode,
      description,
      price_cents: priceCents,
    })
    .eq("id", serviceTypeId);

  if (error) {
    redirect(
      `/admin/services?error=${encodeURIComponent(
        error.code === "23505"
          ? "Služba s tímto názvem už existuje."
          : "Službu se nepodařilo uložit."
      )}`
    );
  }

  revalidatePath("/admin/services");
}

// service_type_id on client_service_assignments is ON DELETE RESTRICT (see
// schema.ts) — Postgres itself refuses the delete while any assignment
// still references this service, surfaced here as a friendly message
// instead of a raw FK-violation error.
export async function deleteServiceType(serviceTypeId: string) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("service_types")
    .delete()
    .eq("id", serviceTypeId);

  if (error) {
    redirect(
      `/admin/services?error=${encodeURIComponent(
        error.code === "23503"
          ? "Tuto službu nelze smazat — je přiřazená některému klientovi."
          : "Službu se nepodařilo smazat."
      )}`
    );
  }

  revalidatePath("/admin/services");
}
