import { Apple, Dumbbell, HandHeart, type LucideIcon } from "lucide-react";

// Exported directly (not just via getServiceIcon) so callers can do
// `SERVICE_ICONS[category] ?? Dumbbell` as a plain member access — a
// wrapping function call in JSX trips the static-components lint rule,
// which can't tell the returned component is a stable reference.
export const SERVICE_ICONS: Record<string, LucideIcon> = {
  trenink: Dumbbell,
  vyziva: Apple,
  regenerace: HandHeart,
};

export function getServiceIcon(category: string): LucideIcon {
  return SERVICE_ICONS[category] ?? Dumbbell;
}

// Strictly two colors: slate (neutral) and wine (the one accent) — no
// category rainbow. Trénink gets the wine treatment (the "primary" service),
// the rest stay slate.
export type ServiceColor = {
  chip: string;
  border: string;
  badge: string;
  text: string;
};

const WINE_COLOR: ServiceColor = {
  chip: "bg-wine/10 text-wine",
  border: "border-l-wine/50",
  badge: "bg-wine/10 text-wine",
  text: "text-wine",
};

const SLATE_COLOR: ServiceColor = {
  chip: "bg-chip text-chip-foreground",
  border: "border-l-border",
  badge: "bg-muted text-muted-foreground",
  text: "text-muted-foreground",
};

const SERVICE_COLORS: Record<string, ServiceColor> = {
  trenink: WINE_COLOR,
  vyziva: SLATE_COLOR,
  regenerace: SLATE_COLOR,
};

export function getServiceColor(category: string): ServiceColor {
  return SERVICE_COLORS[category] ?? SLATE_COLOR;
}
