import Link from "next/link";

import { AssignmentBadge } from "@/components/admin/assignment-badge";
import { Card, CardContent } from "@/design-system/molecules/card";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { listClientsForProvider } from "@/lib/db/queries/clients";
import { LinkButton } from "@/design-system/atoms/link-button";
import { PageHeader } from "@/design-system/layout/page-header";
import { PageContainer } from "@/design-system/layout/page-container";

export default async function ClientsPage() {
  const provider = await getCurrentProvider();
  const clients = await listClientsForProvider(provider.id);

  return (
    <PageContainer>
      <PageHeader
        title="Klienti"
        actions={
          <>
            <LinkButton href="/admin/clients/new" size="sm">
              + Nový klient
            </LinkButton>
          </>
        }
      />

      {clients.length === 0 ? (
        <p className="text-muted-foreground">Zatím žádní klienti.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {clients.map((client) => (
            <Link key={client.id} href={`/admin/clients/${client.id}`}>
              <Card interactive>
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
    </PageContainer>
  );
}
