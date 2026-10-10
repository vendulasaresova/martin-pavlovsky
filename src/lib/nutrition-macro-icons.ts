import { Beef, Droplet, Wheat } from "lucide-react";

// Single source of truth for "which icon means Sacharidy/Bílkoviny/Tuky" —
// used by the macro accordion headers (meal-foods-table.tsx), the score
// breakdown (meal-score-summary.tsx) and the plan overview's "Jídla dne"
// cards (nutrition-plan.tsx).
//
// Deliberately NOT exported from meal-foods-table.tsx even though that's
// where the accordion using these icons lives: that file has "use client"
// at the top, and nutrition-plan.tsx (a Server Component) imports this
// value directly (not as JSX) — every export of a "use client" file
// becomes a client-reference placeholder when imported from a Server
// Component, which only resolves correctly as `<Component />`, not as a
// plain object read with bracket access. A plain module with no directive
// has no such boundary and works as ordinary data on either side.
export const MACRO_ICON: Record<string, typeof Wheat> = {
  Sacharidy: Wheat,
  Bílkoviny: Beef,
  Tuky: Droplet,
};
