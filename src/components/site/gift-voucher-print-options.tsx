"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { ToggleGroup, ToggleGroupItem } from "@/design-system/molecules/toggle-group";
import {
  VOUCHER_CATEGORY_LABELS,
  VOUCHER_THEME_LABELS,
  type VoucherCategory,
  type VoucherTheme,
} from "@/lib/gift-voucher-print";

// Above the print preview: which sheet (category) and which look (theme).
// Kept in the URL, so the preview is just the page re-rendered.
export function GiftVoucherPrintOptions({
  category,
  theme,
  showCategory = true,
}: {
  category: VoucherCategory;
  theme: VoucherTheme;
  // Off when every voucher already has a service (its own category).
  showCategory?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function set(key: string, value: string) {
    const params = new URLSearchParams(searchParams);
    params.set(key, value);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {showCategory && (
        <ToggleGroup aria-label="Kategorie" value={category} onValueChange={(v) => set("kategorie", v)}>
          {Object.entries(VOUCHER_CATEGORY_LABELS).map(([value, label]) => (
            <ToggleGroupItem key={value} value={value}>
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}
      <ToggleGroup aria-label="Motiv" value={theme} onValueChange={(v) => set("motiv", v)}>
        {Object.entries(VOUCHER_THEME_LABELS).map(([value, label]) => (
          <ToggleGroupItem key={value} value={value}>
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
