
import { ClientPaymentsSection } from "@/components/client/payments-section";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { PageHeader } from "@/design-system/layout/page-header";
import { PageContainer } from "@/design-system/layout/page-container";

export default async function ClientPlatbyPage() {
  const client = await getCurrentClient();

  return (
    <PageContainer>
      <PageHeader back={{ href: "/client", label: "Přehled" }} title="Platby" />

      <ClientPaymentsSection clientId={client.id} />
    </PageContainer>
  );
}
