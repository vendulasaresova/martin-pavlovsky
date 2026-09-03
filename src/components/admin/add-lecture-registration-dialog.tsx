"use client";

import { useState } from "react";

import { registerClientForLecture } from "@/app/admin/lectures/actions";
import { Button } from "@/components/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
  const [open, setOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<ClientOption | null>(null);
  const action = registerClientForLecture.bind(null, lectureId);

  const clientOptions: ClientOption[] = clients.map((c) => ({
    value: c.id,
    label: `${c.name} (${c.email})`,
  }));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSelectedClient(null);
      }}
    >
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        + Přidat účastníka
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Přidat účastníka</DialogTitle>
        </DialogHeader>
        <form
          action={async (formData) => {
            await action(formData);
            setOpen(false);
            setSelectedClient(null);
          }}
          className="flex flex-col gap-4"
        >
          <input type="hidden" name="clientId" value={selectedClient?.value ?? ""} />

          <div className="flex flex-col gap-1.5">
            <Label>Existující klient</Label>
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
          </div>

          {!selectedClient && (
            <>
              <p className="text-xs text-muted-foreground">
                Nebo nový účastník (zatím není v seznamu klientů):
              </p>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="reg-new-name">Jméno</Label>
                <Input id="reg-new-name" name="newName" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="reg-new-email">E-mail</Label>
                <Input id="reg-new-email" name="newEmail" type="email" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="reg-new-phone">Telefon (nepovinné)</Label>
                <Input id="reg-new-phone" name="newPhone" type="tel" />
              </div>
            </>
          )}

          <DialogFooter>
            <Button type="submit">Přidat</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
