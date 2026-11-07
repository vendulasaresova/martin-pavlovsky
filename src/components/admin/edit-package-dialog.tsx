"use client";

import { useState } from "react";

import {
  deleteServicePackage,
  updateServicePackage,
} from "@/app/admin/services/actions";
import { PackagePriceFields } from "@/components/admin/package-price-fields";
import { Button } from "@/design-system/atoms/button";
import { ConfirmDialog } from "@/design-system/organisms/confirm-dialog";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetForm, SheetHeader, SheetTitle, SheetTrigger } from "@/design-system/organisms/sheet";
import { Input } from "@/design-system/atoms/input";
import { toast } from "@/design-system/organisms/toast";
import { Field } from "@/design-system/molecules/field";
import { formatPrice } from "@/lib/price";

function DeletePackageButton({
  packageId,
  onDeleted,
}: {
  packageId: string;
  onDeleted: () => void;
}) {
  return (
    <ConfirmDialog
      trigger={<Button type="button" variant="destructive" size="sm" />}
      title="Opravdu smazat tento balíček?"
      confirmLabel="Smazat"
      onConfirm={async () => {
        await deleteServicePackage(packageId);
        onDeleted();
        toast.success("Balíček smazán.");
      }}
    >
      Smazat
    </ConfirmDialog>
  );
}

// No service picker here, unlike AddPackageDialog — a balíček doesn't move
// to a different service after it's created (see deleteServicePackage's own
// comment on why that's safe to just delete-and-recreate instead).
export function EditPackageDialog({
  pkg,
}: {
  pkg: {
    id: string;
    units: number;
    priceCents: number;
    validMonths: number;
    serviceBasePriceCents: number;
    // Set only for a "Balíček Výživa" kind of row (0097 migration) — N
    // units of this service bundled with one purchase of this OTHER
    // (plán) service for one combined price.
    bundledPlanServiceName?: string | null;
    bundledPlanBasePriceCents?: number | null;
  };
}) {
  const [open, setOpen] = useState(false);
  const action = updateServicePackage.bind(null, pkg.id);

  // PackagePriceFields' own calculator assumes "plná cena" = základní cena
  // × počet — correct for a regular same-service package, but a bundle
  // row's real full price is the plán's own price PLUS that, so a
  // synthetic effective per-unit price (one that × units reproduces the
  // real full price) keeps the shared component's math honest without
  // teaching it a second formula.
  const effectiveBasePriceCents = pkg.bundledPlanBasePriceCents
    ? pkg.serviceBasePriceCents + Math.round(pkg.bundledPlanBasePriceCents / pkg.units)
    : pkg.serviceBasePriceCents;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button size="sm" variant="outline" />}>
        Upravit
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Upravit balíček</SheetTitle>
        </SheetHeader>
        <SheetForm
          action={async (formData) => {
            await action(formData);
            setOpen(false);
          }}
        >
          <SheetBody className="flex flex-col gap-4">
            {pkg.bundledPlanServiceName && (
            <p className="text-sm text-muted-foreground">
              Zahrnuje {pkg.bundledPlanServiceName} (
              {formatPrice(pkg.bundledPlanBasePriceCents!)}) + {pkg.units}×
              konzultaci. Počet nastavuje, kolik konzultací je v balíčku celkem.
            </p>
          )}
          <PackagePriceFields
            idPrefix={`edit-package-${pkg.id}`}
            basePriceCents={effectiveBasePriceCents}
            initialUnits={pkg.units}
            initialPriceCents={pkg.priceCents}
            hideFullPriceLine={!!pkg.bundledPlanServiceName}
          />
          <Field label="Platnost (měsíců)" htmlFor={`edit-package-valid-${pkg.id}`}>
            <Input
              id={`edit-package-valid-${pkg.id}`}
              name="validMonths"
              type="number"
              min="1"
              step="1"
              defaultValue={pkg.validMonths}
              required
            />
          </Field>
          </SheetBody>
          <SheetFooter className="sm:justify-between">
            <DeletePackageButton packageId={pkg.id} onDeleted={() => setOpen(false)} />
            <Button type="submit" size="sm">Uložit</Button>
          </SheetFooter>
        </SheetForm>
      </SheetContent>
    </Sheet>
  );
}
