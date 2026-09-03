import { AddServiceDialog } from "@/components/admin/add-service-dialog";
import { EditServiceDialog } from "@/components/admin/edit-service-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

const CATEGORY_LABEL: Record<string, string> = {
  trenink: "Trénink",
  vyziva: "Výživa",
  regenerace: "Regenerace",
};

const MODE_LABEL: Record<string, string> = {
  cyclic: "Cyklická",
  reactive: "Reaktivní",
};

function formatPrice(priceCents: number) {
  return `${(priceCents / 100).toLocaleString("cs-CZ")} Kč`;
}

export default async function AdminServicesPage({
  searchParams,
}: PageProps<"/admin/services">) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data: services } = await supabase
    .from("service_types")
    .select(
      "id, name, category, description, priceCents:price_cents, defaultMode:default_mode"
    )
    .order("category")
    .order("name");

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-medium tracking-tight">Služby</h1>
        <AddServiceDialog />
      </div>

      {typeof error === "string" && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {!services || services.length === 0 ? (
        <p className="text-muted-foreground">Zatím žádná služba.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {services.map((service) => (
            <Card key={service.id} elevated>
              <CardContent className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{service.name}</span>
                    <Badge variant="outline">
                      {CATEGORY_LABEL[service.category] ?? service.category}
                    </Badge>
                    <Badge variant="secondary">
                      {MODE_LABEL[service.defaultMode] ?? service.defaultMode}
                    </Badge>
                  </div>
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
          ))}
        </div>
      )}
    </div>
  );
}
