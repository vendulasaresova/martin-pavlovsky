import Link from "next/link";
import { ArrowLeft, LogOut, Ruler } from "lucide-react";

import { logout } from "@/app/login/actions";
import { EditGoalSheet } from "@/components/client/edit-goal-sheet";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getMyAnamnesis } from "@/lib/db/queries/anamnesis";

// Thin page reusing the same content as the header's avatar dropdown menu —
// this is what the mobile "Profil" bottom-nav tab links to, since the
// dropdown itself isn't reachable from a tab bar the way it is from a
// header button.
export default async function ClientProfilPage() {
  const client = await getCurrentClient();
  const anamnesis = await getMyAnamnesis(client.id);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-6 sm:py-10">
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

      <Card elevated>
        <CardContent className="flex flex-col gap-1">
          <span className="text-sm font-medium text-foreground">{client.name}</span>
          <span className="text-sm text-muted-foreground">{client.email}</span>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3">
        <Button
          size="sm"
          variant="outline"
          className="w-fit"
          nativeButton={false}
          render={<Link href="/client/mereni" />}
        >
          <Ruler />
          Měření
        </Button>

        <EditGoalSheet existing={anamnesis} />

        <form action={logout}>
          <Button type="submit" size="sm" variant="destructive" className="w-fit">
            <LogOut />
            Odhlásit se
          </Button>
        </form>
      </div>
    </div>
  );
}
