import { ClipboardList, LogOut } from "lucide-react";

import { logout } from "@/app/login/actions";
import { Avatar } from "@/design-system/atoms/avatar";
import { LinkButton } from "@/design-system/atoms/link-button";
import { EditProfileDialog } from "@/components/client/edit-profile-dialog";
import { ClientPaymentsSection } from "@/components/client/payments-section";
import { Button } from "@/design-system/atoms/button";
import { Card, CardContent } from "@/design-system/molecules/card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getMyAnamnesis } from "@/lib/db/queries/anamnesis";
import { Alert } from "@/design-system/molecules/alert";
import { PageHeader } from "@/design-system/layout/page-header";
import { PageContainer } from "@/design-system/layout/page-container";

function formatWeight(kg: number) {
  return kg.toLocaleString("cs-CZ", { maximumFractionDigits: 1 });
}

// Used to just mirror the header's avatar dropdown menu content — now the
// client's actual profile hub (contact info + photo, cíl, platby), so
// nothing on it needs a click-through to a separate page to see.
export default async function ClientProfilPage({
  searchParams,
}: PageProps<"/client/profil">) {
  const client = await getCurrentClient();
  const anamnesis = await getMyAnamnesis(client.id);
  const { error } = await searchParams;
  const errorMessage = Array.isArray(error) ? error[0] : error;

  return (
    <PageContainer>
      <PageHeader back={{ href: "/client", label: "Přehled" }} title="Profil" />

      {errorMessage && (
        <Alert>
          {errorMessage}
        </Alert>
      )}

      <Card>
        <CardContent className="flex flex-wrap items-center gap-4">
          <Avatar name={client.name} src={client.avatarUrl} size="xl" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-lg font-medium text-foreground">
              {client.name}
            </span>
            <span className="truncate text-sm text-muted-foreground">{client.email}</span>
            {client.phone && (
              <span className="truncate text-sm text-muted-foreground">{client.phone}</span>
            )}
          </div>
          <EditProfileDialog client={client} />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium text-foreground">Tvůj cíl</span>
            {anamnesis?.primaryGoal ? (
              <span className="text-sm text-muted-foreground">
                {anamnesis.primaryGoal.charAt(0).toUpperCase() + anamnesis.primaryGoal.slice(1)}
                {anamnesis.targetWeightKg != null &&
                  ` · cílová hmotnost ${formatWeight(anamnesis.targetWeightKg)} kg`}
              </span>
            ) : (
              <span className="text-sm text-muted-foreground">Zatím nevyplněno.</span>
            )}
          </div>
          <LinkButton href="/client/anamneza" size="xl" variant="outline" className="w-full sm:w-fit">
            <ClipboardList />
            Něco o mě
          </LinkButton>
        </CardContent>
      </Card>

      <ClientPaymentsSection clientId={client.id} />

      <form action={logout}>
        <Button type="submit" size="xl" variant="destructive" className="w-full sm:w-fit">
          <LogOut />
          Odhlásit se
        </Button>
      </form>
    </PageContainer>
  );
}
