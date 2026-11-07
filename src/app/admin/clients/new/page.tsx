import Link from "next/link";

import { createNewClient } from "@/app/admin/clients/actions";
import { ErrorBanner } from "@/components/admin/error-banner";
import { Button } from "@/design-system/atoms/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/design-system/molecules/card";
import { Input } from "@/design-system/atoms/input";
import { Field } from "@/design-system/molecules/field";

export default function NewClientPage() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <div>
        <Link href="/admin/clients" className="text-sm text-muted-foreground hover:underline">
          ← Klienti
        </Link>
        <h1 className="text-h1 mt-2">Nový klient</h1>
      </div>

      <ErrorBanner />

      <Card>
        <CardHeader>
          <CardTitle>Údaje klienta</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createNewClient} className="flex flex-col gap-4">
            <Field label="Jméno" htmlFor="name">
              <Input id="name" name="name" required />
            </Field>
            <Field label="E-mail" htmlFor="email">
              <Input id="email" name="email" type="email" required />
            </Field>
            <Field label="Telefon" htmlFor="phone">
              <Input id="phone" name="phone" type="tel" />
            </Field>
            <Button type="submit" size="sm" className="mt-2">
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
