import { Apple, Bandage, Dumbbell, HandHeart, type LucideIcon } from "lucide-react";

// Exported directly (not just via getServiceIcon) so callers can do
// `SERVICE_ICONS[category] ?? Dumbbell` as a plain member access — a
// wrapping function call in JSX trips the static-components lint rule,
// which can't tell the returned component is a stable reference.
export const SERVICE_ICONS: Record<string, LucideIcon> = {
  trenink: Dumbbell,
  vyziva: Apple,
  regenerace: HandHeart,
  kineziotejping: Bandage,
};

export function getServiceIcon(category: string): LucideIcon {
  return SERVICE_ICONS[category] ?? Dumbbell;
}
