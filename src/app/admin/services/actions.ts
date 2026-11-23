"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

const CATEGORIES = ["trenink", "vyziva", "regenerace", "kineziotejping"] as const;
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
          ? "Tuto službu nelze smazat, je přiřazená některému klientovi."
          : "Službu se nepodařilo smazat."
      )}`
    );
  }

  revalidatePath("/admin/services");
}

function parsePackageFields(formData: FormData) {
  const units = Number(formData.get("units"));
  const priceCents = parsePriceCents(formData);
  const validMonths = Number(formData.get("validMonths"));

  if (
    !Number.isInteger(units) ||
    units < 2 ||
    priceCents === null ||
    !Number.isInteger(validMonths) ||
    validMonths < 1
  ) {
    return null;
  }

  return { units, priceCents, validMonths };
}

// A balíček is always tied to one service_type_id (service_packages' own
// FK, ON DELETE CASCADE — see schema.ts) and never moves to a different
// service after creation, so unlike updateServiceType there's no "which
// service" field to re-validate here, only the numbers.
export async function createServicePackage(formData: FormData) {
  const supabase = await createClient();

  const serviceTypeId = String(formData.get("serviceTypeId") ?? "");
  const fields = parsePackageFields(formData);

  if (!serviceTypeId || !fields) {
    redirect(
      `/admin/services?error=${encodeURIComponent(
        "Vyplňte službu, platný počet (aspoň 2), cenu a platnost."
      )}`
    );
  }

  const { error } = await supabase.from("service_packages").insert({
    service_type_id: serviceTypeId,
    units: fields.units,
    price_cents: fields.priceCents,
    valid_months: fields.validMonths,
  });

  if (error) {
    redirect(
      `/admin/services?error=${encodeURIComponent(
        error.code === "23505"
          ? "Balíček s tímhle počtem u téhle služby už existuje."
          : "Balíček se nepodařilo uložit."
      )}`
    );
  }

  revalidatePath("/admin/services");
  revalidatePath("/cenik");
}

export async function updateServicePackage(packageId: string, formData: FormData) {
  const supabase = await createClient();

  const fields = parsePackageFields(formData);
  if (!fields) {
    redirect(
      `/admin/services?error=${encodeURIComponent(
        "Vyplňte platný počet (aspoň 2), cenu a platnost."
      )}`
    );
  }

  const { error } = await supabase
    .from("service_packages")
    .update({
      units: fields.units,
      price_cents: fields.priceCents,
      valid_months: fields.validMonths,
    })
    .eq("id", packageId);

  if (error) {
    redirect(
      `/admin/services?error=${encodeURIComponent(
        error.code === "23505"
          ? "Balíček s tímhle počtem u téhle služby už existuje."
          : "Balíček se nepodařilo uložit."
      )}`
    );
  }

  revalidatePath("/admin/services");
  revalidatePath("/cenik");
}

// No FK restrict to worry about here the way deleteServiceType has —
// client_service_assignments only ever snapshots a package's price/units/
// valid_until at the moment it's assigned (createAssignment), it never
// references the service_packages row itself, so deleting a package
// definition can't be blocked by (or break) any assignment already made
// from it.
export async function deleteServicePackage(packageId: string) {
  const supabase = await createClient();

  const { error } = await supabase.from("service_packages").delete().eq("id", packageId);

  if (error) {
    redirect(
      `/admin/services?error=${encodeURIComponent("Balíček se nepodařilo smazat.")}`
    );
  }

  revalidatePath("/admin/services");
  revalidatePath("/cenik");
}
