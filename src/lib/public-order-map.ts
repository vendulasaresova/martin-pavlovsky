import type { PublicOrderConfig, PublicOrderOption } from "@/components/site/public-order-sheet";
import type { BookableService, OrderableOption, ServicePackage } from "@/lib/db/queries/services";

// Matches services-content.ts's offer names/variant labels to a real,
// orderable thing in the database — names were kept in sync with the DB on
// purpose (Konzultace's own rename, 2026-10) specifically so this mapping
// could stay name-based instead of needing a second "orderKey" field
// threaded through the marketing content. Keyed "Offer name" for an offer's
// own headline price, "Offer name::Variant label" for a priced row inside
// it (service-offers.tsx's Variants).
//
// The two "Balíček Výživa" bundle prices live in service_packages as rows
// with bundledPlanServiceTypeId set (0097 migration) — admin-editable, same
// as any other package, not hardcoded here any more.

// Package variant labels, exactly as service-offers.tsx's Variants prints
// them (Czech plural of "konzultace"/"trénink") — keyed by service name +
// units, same two axes a packaged assignment actually varies on.
function packageVariantLabel(serviceName: string, units: number): string {
  if (serviceName === "Konzultace") {
    return units === 1 ? "1 konzultace" : units <= 4 ? `${units} konzultace` : `${units} konzultací`;
  }
  return `${units} tréninků`;
}

export function buildPublicOrderMap(
  bookable: BookableService[],
  orderable: OrderableOption[],
  packages: ServicePackage[] = []
): Map<string, PublicOrderConfig> {
  const map = new Map<string, PublicOrderConfig>();

  const konzultace = bookable.find((s) => s.name === "Konzultace");
  const konzultaceServiceTypeId = konzultace?.id;

  for (const service of bookable) {
    if (service.priceCents == null) continue; // InBody etc. — not sold here
    map.set(service.name, {
      kind: "direct",
      serviceTypeId: service.id,
      priceCents: service.priceCents,
    });
  }

  for (const option of orderable) {
    if (option.kind === "package") {
      const config: PublicOrderConfig = {
        kind: "package",
        serviceTypeId: option.serviceTypeId,
        units: option.units,
        priceCents: option.priceCents,
      };
      const variantLabel = packageVariantLabel(option.serviceName, option.units);
      map.set(`${option.serviceName}::${variantLabel}`, config);
      // Osobní trénink's packages live inside a differently-named card
      // ("Balíčky tréninků") in services-content.ts, not one titled
      // "Osobní trénink" — Variants (service-offers.tsx) looks the key up
      // by that card's own name, so it needs its own alias too.
      if (option.serviceName === "Osobní trénink") {
        map.set(`Balíčky tréninků::${variantLabel}`, config);
      }
      continue;
    }

    if (!konzultaceServiceTypeId) continue; // shouldn't happen, but a plan with no konzultace to attach isn't orderable here
    // The bundle is ordered from its own "Balíček Výživa" card (below), not
    // as a toggle on the plain plán.
    map.set(option.serviceName, {
      kind: "plan",
      serviceTypeId: option.serviceTypeId,
      konzultaceServiceTypeId,
      priceCents: option.priceCents,
      requiresIntake: option.serviceName.startsWith("Nutriční plán"),
    });
  }

  // The two featured "Balíček Výživa" cards — always the bundle, no toggle.
  if (konzultaceServiceTypeId) {
    const plan = orderable.find(
      (o): o is Extract<OrderableOption, { kind: "plan" }> =>
        o.kind === "plan" && o.serviceName === "Nutriční plán"
    );
    const planOmezeni = orderable.find(
      (o): o is Extract<OrderableOption, { kind: "plan" }> =>
        o.kind === "plan" && o.serviceName === "Nutriční plán s výživovým omezením"
    );
    const bundlePrice = packages.find((pkg) => pkg.bundledPlanServiceTypeId === plan?.serviceTypeId)
      ?.priceCents;
    const bundleOmezeniPrice = packages.find(
      (pkg) => pkg.bundledPlanServiceTypeId === planOmezeni?.serviceTypeId
    )?.priceCents;
    if (plan && bundlePrice != null) {
      map.set("Balíček Výživa", {
        kind: "plan",
        serviceTypeId: plan.serviceTypeId,
        konzultaceServiceTypeId,
        priceCents: bundlePrice,
        lockedBundle: true,
        requiresIntake: true,
      });
    }
    if (planOmezeni && bundleOmezeniPrice != null) {
      map.set("Balíček Výživa::S výživovým omezením", {
        kind: "plan",
        serviceTypeId: planOmezeni.serviceTypeId,
        konzultaceServiceTypeId,
        priceCents: bundleOmezeniPrice,
        lockedBundle: true,
        requiresIntake: true,
      });

      // "Nutriční plán" itself also carries this as a plain variant row
      // (services-content.ts), not a card of its own — alias the same
      // config under the "Offer::Variant" key Variants (service-offers.tsx)
      // actually looks up. Non-bundle here (plain plán + 1 konzultace),
      // unlike the Balíček Výživa alias above.
      const omezeniConfig = map.get("Nutriční plán s výživovým omezením");
      if (omezeniConfig) {
        map.set("Nutriční plán::S výživovým omezením", omezeniConfig);
      }
    }
  }

  return map;
}

// Services ordered from one shared sheet with a variant select, wherever
// they're offered: the order sheet lists every member (that resolves in
// orderMap) so the client can still switch, e.g. from a 60 to a 30 min
// massage. `title` names the sheet, since the chosen variant can change.
export const ORDER_GROUPS = {
  masaz: {
    title: "Masáž",
    members: ["Masáž 30 minut", "Masáž 60 minut", "Masáž 90 minut"],
  },
  kineziotejping: {
    title: "Kineziotejping",
    members: ["Tejpování jedné partie", "Tejpování více partií"],
  },
} as const;

export type OrderGroupId = keyof typeof ORDER_GROUPS;

export function orderGroupOptions(
  group: OrderGroupId,
  orderMap: Map<string, PublicOrderConfig>
): PublicOrderOption[] {
  return ORDER_GROUPS[group].members.flatMap((name) => {
    const config = orderMap.get(name);
    return config ? [{ label: name, config }] : [];
  });
}
