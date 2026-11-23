// The printed voucher's options (see components/site/gift-voucher-print):
// which sheet (category) and which look (theme). Shared by the print pages
// and the option toggles above them.

export type VoucherCategory = "masaze" | "trenink" | "vyziva";
export type VoucherTheme = "svetla" | "tmava" | "odstrizek";

export const VOUCHER_CATEGORY_LABELS: Record<VoucherCategory, string> = {
  masaze: "Masáže",
  trenink: "Trénink",
  vyziva: "Výživa",
};

export const VOUCHER_THEME_LABELS: Record<VoucherTheme, string> = {
  svetla: "Světlá",
  tmava: "Tmavá",
  odstrizek: "Tmavý odstřižek",
};

export function parseVoucherCategory(value: unknown): VoucherCategory | null {
  return typeof value === "string" && value in VOUCHER_CATEGORY_LABELS ? (value as VoucherCategory) : null;
}

export function parseVoucherTheme(value: unknown): VoucherTheme {
  return typeof value === "string" && value in VOUCHER_THEME_LABELS ? (value as VoucherTheme) : "svetla";
}

// Which sheet a sold voucher belongs on, from its service.
export function voucherCategoryForService(slug: string | null | undefined): VoucherCategory | null {
  if (!slug) return null;
  if (slug.startsWith("masaz") || slug.startsWith("kineziotejping")) return "masaze";
  if (slug === "osobni-trenink" || slug === "trenink-plan") return "trenink";
  if (slug.startsWith("nutricni-plan") || slug === "kontrolni-konzultace") return "vyziva";
  return null;
}
