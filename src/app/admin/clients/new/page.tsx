import Link from "next/link";

import { createNewClient } from "@/app/admin/clients/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default async function NewClientPage({
  searchParams,
}: PageProps<"/admin/clients/new">) {
  const { error } = await searchParams;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <div>
        <Link href="/admin/clients" className="text-sm text-muted-foreground hover:underline">
          ← Klienti
        </Link>
        <h1 className="mt-2 text-2xl font-medium tracking-tight">Nový klient</h1>
      </div>

      {typeof error === "string" && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Údaje klienta</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createNewClient} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">Jméno</Label>
              <Input id="name" name="name" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" name="email" type="email" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="phone">Telefon</Label>
              <Input id="phone" name="phone" type="tel" />
            </div>
            <Button type="submit" className="mt-2">
              Uložit klienta
            </Button>
          </form>
        </CardContent>
      </Card>
      <p className="text-sm text-muted-foreground">
        Služby přidáš v dalším kroku, na stránce klienta.
      </p>
    </div>
  );
}
