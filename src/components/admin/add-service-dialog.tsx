"use client";

import { useState } from "react";

import { createServiceType } from "@/app/admin/services/actions";
import { FormSelect } from "@/components/admin/form-select";
import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";

const CATEGORY_OPTIONS = [
  { value: "trenink", label: "Trénink" },
  { value: "vyziva", label: "Výživa" },
  { value: "regenerace", label: "Regenerace" },
];

const MODE_OPTIONS = [
  { value: "cyclic", label: "Cyklická (opakovaný plán)" },
  { value: "reactive", label: "Reaktivní (jednorázové sezení)" },
];

export function AddServiceDialog() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>+ Přidat službu</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Přidat službu</DialogTitle>
        </DialogHeader>
        <form
          action={async (formData) => {
            await createServiceType(formData);
            setOpen(false);
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="add-service-name">Název</Label>
            <Input id="add-service-name" name="name" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label>Kategorie</Label>
              <FormSelect
                name="category"
                placeholder="Vyberte kategorii"
                className="w-full"
                options={CATEGORY_OPTIONS}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Typ</Label>
              <FormSelect
                name="mode"
                placeholder="Vyberte typ"
                className="w-full"
                options={MODE_OPTIONS}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="add-service-price">Cena (Kč)</Label>
            <Input
              id="add-service-price"
              name="priceKc"
              type="number"
              min="1"
              step="1"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="add-service-description">Popis (nepovinné)</Label>
            <Textarea id="add-service-description" name="description" rows={2} />
          </div>
          <DialogFooter>
            <Button type="submit">Přidat</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
