
import { ClientPaymentsSection } from "@/components/client/payments-section";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { PageHeader } from "@/design-system/layout/page-header";

export default async function ClientPlatbyPage() {
  const client = await getCurrentClient();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 py-6 sm:py-10">
      <PageHeader back={{ href: "/client", label: "Přehled" }} title="Platby" />

      <ClientPaymentsSection clientId={client.id} />
    </div>
  );
}
