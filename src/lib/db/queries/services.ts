import { createClient } from "@/lib/supabase/server";

export type BookableService = {
  id: string;
  slug: string;
  name: string;
  category: string;
  priceCents: number | null;
  durationMinutes: number;
};

// The full offering catalog (Ceník) — global, not client-scoped (RLS:
// service_types_select_authenticated allows any signed-in user to read it).
// Powers the "Služba" picker in BookingSheet and the public /rezervace
// widget: a client (or visitor) books directly off this list rather than
// being limited to services already assigned to them —
// create_client_booking_for_service()/create_public_booking() create the
// assignment on the fly the first time someone books a given service.
// Filtered to duration_minutes IS NOT NULL — "cyclic" deliverables
// (nutrition/training plans) aren't a single time-boxed session and have no
// duration to build a calendar slot from, so they're not bookable here.
export async function getBookableServices(): Promise<BookableService[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("service_types")
    .select("id, slug, name, category, priceCents:price_cents, durationMinutes:duration_minutes")
    .not("duration_minutes", "is", null)
    .order("category")
    .order("name")
    .returns<BookableService[]>();

  if (error) throw error;
  return data ?? [];
}

// The one thing a signed-out visitor can book on the public /rezervace page
// — a free, ~15 min "get acquainted" call. Deliberately not the same
// service as "Konzultace" (paid, 30 min, anamnéza + InBody — the real
// intake/check-in, booked once someone's already a client-in-progress): the
// two used to blur together under one name, which is how the site ended up
// promising a free consultation while the only bookable one cost money.
// Matched by slug, not name — slugs are the table's actual unique key,
// names are just display text an admin could edit later.
export async function getIntroConsultationService(): Promise<BookableService | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("service_types")
    .select("id, slug, name, category, priceCents:price_cents, durationMinutes:duration_minutes")
    .eq("slug", "uvodni-setkani")
    .not("duration_minutes", "is", null)
    .maybeSingle()
    .returns<BookableService | null>();

  if (error) throw error;
  return data;
}

export type ServicePackage = {
  id: string;
  serviceTypeId: string;
  serviceSlug: string;
  serviceName: string;
  serviceCategory: string;
  // service_types.price_cents for the single-unit service this packages —
  // what /cenik weighs the package's per-unit price and % savings against.
  serviceBasePriceCents: number;
  units: number;
  priceCents: number;
  validMonths: number;
  // Set only for the "Balíček Výživa" kind of row (0097 migration) — units
  // of Konzultace bundled with one purchase of this plan for a single
  // combined price. Null for every regular same-service package.
  bundledPlanServiceTypeId: string | null;
  bundledPlanServiceName: string | null;
  bundledPlanBasePriceCents: number | null;
};

// Every discounted multi-session package on offer (service_packages table,
// 0088 migration) — used by /admin/services (to list + let the provider
// edit/delete them), /cenik (to render their price-list rows), and
// getOrderableCatalog below (the client zone's own self-service picker).
// One query, three readers, instead of three copies of the same join.
export async function getServicePackages(): Promise<ServicePackage[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("service_packages")
    .select(
      `id, serviceTypeId:service_type_id, units, priceCents:price_cents, validMonths:valid_months,
       serviceType:service_types!service_packages_service_type_id_service_types_id_fk ( slug, name, category, priceCents:price_cents ),
       bundledPlan:service_types!service_packages_bundled_plan_service_type_id_fkey ( id, name, priceCents:price_cents )`
    )
    .order("units")
    .returns<
      {
        id: string;
        serviceTypeId: string;
        units: number;
        priceCents: number;
        validMonths: number;
        serviceType: { slug: string; name: string; category: string; priceCents: number } | null;
        bundledPlan: { id: string; name: string; priceCents: number } | null;
      }[]
    >();

  if (error) throw error;

  return (data ?? [])
    .filter((row) => row.serviceType)
    .map((row) => ({
      id: row.id,
      serviceTypeId: row.serviceTypeId,
      serviceSlug: row.serviceType!.slug,
      serviceName: row.serviceType!.name,
      serviceCategory: row.serviceType!.category,
      serviceBasePriceCents: row.serviceType!.priceCents,
      units: row.units,
      priceCents: row.priceCents,
      validMonths: row.validMonths,
      bundledPlanServiceTypeId: row.bundledPlan?.id ?? null,
      bundledPlanServiceName: row.bundledPlan?.name ?? null,
      bundledPlanBasePriceCents: row.bundledPlan?.priceCents ?? null,
    }));
}

export type OrderableOption =
  | {
      kind: "plan";
      serviceTypeId: string;
      serviceName: string;
      priceCents: number;
      priceNote: string | null;
    }
  | {
      kind: "package";
      serviceTypeId: string;
      serviceName: string;
      units: number;
      priceCents: number;
      validMonths: number;
    };

// What OrderPackageSheet (client zone) lets a client request up front, QR
// and all, through order_client_package() (0085/0089 migrations) — the
// self-service equivalent of what an admin sets up by hand in
// createAssignment (admin/clients/actions.ts). Two kinds, both resolved
// server-side from trusted data (never from client input, see that RPC):
// a "plan" is a cyclic deliverable with no calendar slot of its own
// (duration_minutes IS NULL — same flag getBookableServices filters on, the
// opposite way), a "package" is a multi-session discount from the
// service_packages table. inbody-mereni also has a null duration but for an
// unrelated reason (done by a third party, see the 0078 migration) — not
// something to self-order here, so it's excluded by slug, same carve-out
// style as getIntroConsultationService/getMassageServices.
export async function getOrderableCatalog(): Promise<OrderableOption[]> {
  const supabase = await createClient();

  const [{ data, error }, packages] = await Promise.all([
    supabase
      .from("service_types")
      .select(
        "id, slug, name, priceCents:price_cents, durationMinutes:duration_minutes, priceNote:price_note"
      )
      .returns<
        {
          id: string;
          slug: string;
          name: string;
          priceCents: number;
          durationMinutes: number | null;
          priceNote: string | null;
        }[]
      >(),
    getServicePackages(),
  ]);

  if (error) throw error;

  const plans: OrderableOption[] = (data ?? [])
    .filter((s) => s.durationMinutes === null && s.slug !== "inbody-mereni")
    .map((s) => ({
      kind: "plan" as const,
      serviceTypeId: s.id,
      serviceName: s.name,
      priceCents: s.priceCents,
      priceNote: s.priceNote,
    }));

  // Excludes a "Balíček Výživa" bundle row (bundledPlanServiceTypeId set,
  // 0097 migration) — that one needs a plan + a konzultace slot together
  // (create_public_order's own branch), not a plain "buy N units" package
  // this self-service picker (OrderPackageSheet, client zone) only ever
  // creates.
  const packageOptions: OrderableOption[] = packages
    .filter((pkg) => !pkg.bundledPlanServiceTypeId)
    .map((pkg) => ({
      kind: "package" as const,
      serviceTypeId: pkg.serviceTypeId,
      serviceName: pkg.serviceName,
      units: pkg.units,
      priceCents: pkg.priceCents,
      validMonths: pkg.validMonths,
    }));

  return [...plans, ...packageOptions];
}

// The massage lengths (masaz-30 / masaz-60 / masaz-90) — the one exception
// to "signed-out visitors only book the intro call": a massage doesn't need
// an intake first, so /rezervace?sluzba=masaz books it directly. Matched by
// slug prefix, not category: "regenerace" also covers non-massage services.
export async function getMassageServices(): Promise<BookableService[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("service_types")
    .select("id, slug, name, category, priceCents:price_cents, durationMinutes:duration_minutes")
    .like("slug", "masaz-%")
    .not("duration_minutes", "is", null)
    .order("duration_minutes")
    .returns<BookableService[]>();

  if (error) throw error;
  return data ?? [];
}
