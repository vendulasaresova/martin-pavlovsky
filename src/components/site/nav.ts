// Single source of truth for the public site's primary navigation — shared
// by the pill header (site-header.tsx) and the footer (site-footer.tsx) so
// the two can't drift. Route-group pages under src/app/(marketing) keep
// their clean top-level URLs (the "(marketing)" folder is not a segment).
export type MarketingNavItem = {
  href: string;
  label: string;
};

export const MARKETING_NAV: MarketingNavItem[] = [
  { href: "/sluzby", label: "Služby" },
  { href: "/jak-to-probiha", label: "Jak to probíhá" },
  { href: "/cenik", label: "Ceník" },
  { href: "/caste-dotazy", label: "Časté dotazy" },
  { href: "/o-mne", label: "O mně" },
];
