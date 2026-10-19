import Link from "next/link";
import { ArrowLeft, LogOut } from "lucide-react";

import { logout } from "@/app/login/actions";
import { AvatarCircle } from "@/components/client/avatar-circle";
import { EditGoalSheet } from "@/components/client/edit-goal-sheet";
import { EditProfileDialog } from "@/components/client/edit-profile-dialog";
import { ClientPaymentsSection } from "@/components/client/payments-section";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getMyAnamnesis } from "@/lib/db/queries/anamnesis";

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
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 py-6 sm:py-10">
      <div className="flex flex-col gap-4">
        <Link
          href="/client"
          className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Přehled
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Profil
        </h1>
      </div>

      {errorMessage && (
        <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </p>
      )}

      <Card elevated>
        <CardContent className="flex flex-wrap items-center gap-4">
          <AvatarCircle client={client} size="xl" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-lg font-semibold text-foreground">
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

      <Card elevated>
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
          <EditGoalSheet existing={anamnesis} />
        </CardContent>
      </Card>

      <ClientPaymentsSection clientId={client.id} />

      <form action={logout}>
        <Button type="submit" size="xl" variant="destructive" className="w-fit">
          <LogOut />
          Odhlásit se
        </Button>
      </form>
    </div>
  );
}
