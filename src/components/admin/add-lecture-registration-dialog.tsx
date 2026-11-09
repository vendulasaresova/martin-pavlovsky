"use client";

import { useState } from "react";

import { registerClientForLecture } from "@/app/admin/lectures/actions";
import { FormDialog } from "@/design-system/organisms/form-dialog";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/design-system/molecules/combobox";
import { Input } from "@/design-system/atoms/input";
import { Field } from "@/design-system/molecules/field";

type ClientOption = { value: string; label: string };

// Same "existing client via combobox, or walk-in name+email" split as
// registerClientForLecture itself — the new-participant fields only show
// once no existing client is selected, since picking one makes them
// irrelevant (the server action ignores them when clientId is set).
export function AddLectureRegistrationDialog({
  lectureId,
  clients,
}: {
  lectureId: string;
  clients: { id: string; name: string; email: string }[];
}) {
  const [selectedClient, setSelectedClient] = useState<ClientOption | null>(null);

  const clientOptions: ClientOption[] = clients.map((c) => ({
    value: c.id,
    label: `${c.name} (${c.email})`,
  }));

  return (
    <FormDialog
      trigger="+ Přidat účastníka"
      title="Přidat účastníka"
      action={registerClientForLecture.bind(null, lectureId)}
      onOpenChange={(next) => {
        if (!next) setSelectedClient(null);
      }}
      onSubmitted={() => setSelectedClient(null)}
    >
      <input type="hidden" name="clientId" value={selectedClient?.value ?? ""} />

      <Field label="Existující klient">
        <Combobox
          items={clientOptions}
          value={selectedClient}
          isItemEqualToValue={(a, b) => a.value === b.value}
          onValueChange={setSelectedClient}
        >
          <ComboboxInput placeholder="Najít klienta…" className="w-full" />
          <ComboboxContent>
            <ComboboxEmpty>Žádný klient nenalezen.</ComboboxEmpty>
            <ComboboxList>
              {(item: ClientOption) => (
                <ComboboxItem key={item.value} value={item}>
                  {item.label}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </Field>

      {!selectedClient && (
        <>
          <p className="text-xs text-muted-foreground">
            Nebo nový účastník (zatím není v seznamu klientů):
          </p>
          <Field label="Jméno" htmlFor="reg-new-name">
            <Input id="reg-new-name" name="newName" />
          </Field>
          <Field label="E-mail" htmlFor="reg-new-email">
            <Input id="reg-new-email" name="newEmail" type="email" />
          </Field>
          <Field label="Telefon (nepovinné)" htmlFor="reg-new-phone">
            <Input id="reg-new-phone" name="newPhone" type="tel" />
          </Field>
        </>
      )}
    </FormDialog>
  );
}
