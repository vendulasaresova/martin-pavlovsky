import Link from "next/link";

import { AssignmentBadge } from "@/components/admin/assignment-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { listClientsForProvider } from "@/lib/db/queries/clients";

export default async function ClientsPage() {
  const provider = await getCurrentProvider();
  const clients = await listClientsForProvider(provider.id);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-medium tracking-tight">Klienti</h1>
        <Button size="sm" nativeButton={false} render={<Link href="/admin/clients/new" />}>
          + Nový klient
        </Button>
      </div>

      {clients.length === 0 ? (
        <p className="text-muted-foreground">Zatím žádní klienti.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {clients.map((client) => (
            <Link key={client.id} href={`/admin/clients/${client.id}`}>
              <Card elevated interactive>
                <CardContent className="flex items-center justify-between gap-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-medium">{client.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {client.email}
                      {client.phone ? ` · ${client.phone}` : ""}
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {client.assignments.map((a) => (
                      <AssignmentBadge
                        key={a.id}
                        serviceName={a.serviceName}
                        status={a.status}
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
