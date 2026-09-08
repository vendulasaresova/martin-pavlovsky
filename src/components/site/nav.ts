// Single source of truth for the public site's navigation — shared by the
// pill header (site-header.tsx) and the footer (site-footer.tsx) so the two
// can't drift. Route-group pages under src/app/(marketing) keep their clean
// top-level URLs (the "(marketing)" folder is not a segment).
export type MarketingNavItem = {
  href: string;
  label: string;
};

// Primary nav — the pill header and the footer's "Stránky" list.
export const MARKETING_NAV: MarketingNavItem[] = [
  { href: "/sluzby", label: "Služby" },
  { href: "/jak-to-probiha", label: "Jak to probíhá" },
  { href: "/cenik", label: "Ceník" },
  { href: "/o-mne", label: "O mně" },
];

// Secondary pages — reachable from the footer and from in-page links (e.g.
// the CtaBanner and every "Domluvit konzultaci" button), but deliberately
// kept out of the primary header nav so it stays short.
export const SECONDARY_NAV: MarketingNavItem[] = [
  { href: "/rezervace", label: "Rezervace" },
  { href: "/caste-dotazy", label: "Časté dotazy" },
];

// Full page list for the footer's "Stránky" column.
export const FOOTER_NAV: MarketingNavItem[] = [...MARKETING_NAV, ...SECONDARY_NAV];
