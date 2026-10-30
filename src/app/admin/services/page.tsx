import { AddPackageDialog } from "@/components/admin/add-package-dialog";
import { AddServiceDialog } from "@/components/admin/add-service-dialog";
import { EditPackageDialog } from "@/components/admin/edit-package-dialog";
import { EditServiceDialog } from "@/components/admin/edit-service-dialog";
import { ErrorBanner } from "@/components/admin/error-banner";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getServicePackages } from "@/lib/db/queries/services";
import { formatValidityPeriod } from "@/lib/packages";
import { createClient } from "@/lib/supabase/server";

// Výživa, pak Trénink, pak Masáže — in that order, not alphabetically or by
// whatever order Postgres happens to return the category enum in.
const CATEGORY_SECTIONS: { value: string; label: string }[] = [
  { value: "vyziva", label: "Výživa" },
  { value: "trenink", label: "Trénink" },
  { value: "regenerace", label: "Masáže" },
];

function formatPrice(priceCents: number) {
  return `${(priceCents / 100).toLocaleString("cs-CZ")} Kč`;
}

export default async function AdminServicesPage() {
  const supabase = await createClient();
  const [{ data: services }, packages] = await Promise.all([
    supabase
      .from("service_types")
      .select(
        "id, name, category, description, priceCents:price_cents, defaultMode:default_mode"
      )
      .order("category")
      .order("name"),
    getServicePackages(),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-medium tracking-tight">Služby</h1>
        <div className="flex items-center gap-2">
          <AddPackageDialog
            services={(services ?? []).map((s) => ({
              id: s.id,
              name: s.name,
              priceCents: s.priceCents,
            }))}
          />
          <AddServiceDialog />
        </div>
      </div>

      <ErrorBanner />

      {!services || services.length === 0 ? (
        <p className="text-muted-foreground">Zatím žádná služba.</p>
      ) : (
        <div className="flex flex-col gap-6">
          {CATEGORY_SECTIONS.map((section) => {
            const sectionServices = services.filter((s) => s.category === section.value);
            if (sectionServices.length === 0) return null;

            // Plain service_types rows plus every service_packages row
            // (0088 migration) offered on top of them — balíčky are their
            // own, editable DB rows now, same as the service itself.
            const rows = sectionServices.flatMap((service) => [
              {
                key: service.id,
                priceCents: service.priceCents,
                node: (
                  <Card key={service.id} elevated>
                    <CardContent className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-medium">{service.name}</span>
                        {service.description && (
                          <span className="text-sm text-muted-foreground">
                            {service.description}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium tabular-nums">
                          {formatPrice(service.priceCents)}
                        </span>
                        <EditServiceDialog service={service} />
                      </div>
                    </CardContent>
                  </Card>
                ),
              },
              ...packages
                .filter((pkg) => pkg.serviceTypeId === service.id)
                .map((pkg) => ({
                  key: pkg.id,
                  priceCents: pkg.priceCents,
                  node: (
                    <Card key={pkg.id} elevated className="border-dashed">
                      <CardContent className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">
                              {pkg.bundledPlanServiceName
                                ? `${pkg.bundledPlanServiceName} + ${pkg.units}× ${service.name}`
                                : `${service.name} · balíček ${pkg.units}×`}
                            </span>
                            <Badge variant="outline">
                              {pkg.bundledPlanServiceName ? "Balíček Výživa" : "Balíček"}
                            </Badge>
                          </div>
                          <span className="text-sm text-muted-foreground">
                            platí {formatValidityPeriod(pkg.validMonths)} od zaplacení
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium tabular-nums">
                            {formatPrice(pkg.priceCents)}
                          </span>
                          <EditPackageDialog pkg={pkg} />
                        </div>
                      </CardContent>
                    </Card>
                  ),
                })),
            ]);
            rows.sort((a, b) => a.priceCents - b.priceCents);

            return (
              <div key={section.value} className="flex flex-col gap-2">
                <h2 className="text-lg font-medium tracking-tight">{section.label}</h2>
                {rows.map((row) => row.node)}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
