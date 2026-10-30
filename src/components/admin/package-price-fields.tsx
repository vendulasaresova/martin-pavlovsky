"use client";

import { useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function formatKc(cents: number) {
  return `${(cents / 100).toLocaleString("cs-CZ")} Kč`;
}

// Počet + Sleva (%) + Cena za balíček (Kč), all three kept in sync against
// the service's own single-unit price — only "units" and the Kč price
// (name="priceKc") actually get submitted; "Sleva" has no name of its own,
// it's a second dial on that same number, not a column service_packages
// has (or needs) to store.
export function PackagePriceFields({
  idPrefix,
  basePriceCents,
  initialUnits,
  initialPriceCents,
  hideFullPriceLine = false,
}: {
  idPrefix: string;
  // null before a service is picked (AddPackageDialog, before the Select
  // fires) — the calculator just stays blank/disabled until then.
  basePriceCents: number | null;
  initialUnits?: number;
  initialPriceCents?: number;
  // A "Balíček Výživa" bundle row (0097 migration) passes a synthetic
  // basePriceCents so the Sleva % dial still works, but "základní × počet"
  // as its own line would show a fake per-unit price that doesn't exist —
  // EditPackageDialog explains that row's real breakdown separately instead.
  hideFullPriceLine?: boolean;
}) {
  const [units, setUnits] = useState<number | "">(initialUnits ?? "");
  const [priceKc, setPriceKc] = useState<number | "">(
    initialPriceCents != null ? initialPriceCents / 100 : ""
  );

  const unitsNum = typeof units === "number" && units > 0 ? units : 0;
  const fullPriceCents = basePriceCents != null && unitsNum > 0 ? basePriceCents * unitsNum : null;
  const priceCents = typeof priceKc === "number" ? Math.round(priceKc * 100) : null;
  const discountPercent =
    fullPriceCents != null && fullPriceCents > 0 && priceCents != null
      ? Math.round((1 - priceCents / fullPriceCents) * 100)
      : null;

  function applyDiscount(nextDiscount: number) {
    if (fullPriceCents == null) return;
    setPriceKc(Math.round((fullPriceCents * (1 - nextDiscount / 100)) / 100));
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${idPrefix}-units`}>Počet v balíčku</Label>
          <Input
            id={`${idPrefix}-units`}
            name="units"
            type="number"
            min="2"
            step="1"
            value={units}
            onChange={(e) => {
              const next = e.target.value === "" ? "" : Number(e.target.value);
              setUnits(next);
              // Keep the current % fixed and re-price for the new size,
              // instead of leaving the Kč price stale for the old count.
              if (
                discountPercent != null &&
                basePriceCents != null &&
                typeof next === "number" &&
                next > 0
              ) {
                const nextFull = basePriceCents * next;
                setPriceKc(Math.round((nextFull * (1 - discountPercent / 100)) / 100));
              }
            }}
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${idPrefix}-discount`}>Sleva (%)</Label>
          <Input
            id={`${idPrefix}-discount`}
            type="number"
            min="0"
            max="99"
            step="1"
            value={discountPercent ?? ""}
            disabled={fullPriceCents == null}
            onChange={(e) => {
              if (e.target.value === "") return;
              applyDiscount(Number(e.target.value));
            }}
          />
        </div>
      </div>

      {fullPriceCents != null && !hideFullPriceLine && (
        <p className="text-xs text-muted-foreground">
          {formatKc(basePriceCents!)} × {unitsNum} = {formatKc(fullPriceCents)} bez slevy
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${idPrefix}-price`}>Cena za celý balíček (Kč)</Label>
        <Input
          id={`${idPrefix}-price`}
          name="priceKc"
          type="number"
          min="1"
          step="1"
          value={priceKc}
          onChange={(e) => setPriceKc(e.target.value === "" ? "" : Number(e.target.value))}
          required
        />
      </div>
    </>
  );
}
