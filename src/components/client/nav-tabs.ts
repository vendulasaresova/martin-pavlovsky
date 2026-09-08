"use client";

import { usePathname } from "next/navigation";
import {
  Apple,
  CalendarDays,
  Dumbbell,
  Home,
  LineChart,
  type LucideIcon,
} from "lucide-react";

export type NavTab = {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
};

// Shared between BottomNav (mobile) and DesktopNav (header, md+) so both
// navs always list the same sections in the same order. Platby/Profil live
// in the AvatarMenu dropdown instead (see layout.tsx) — not primary
// wayfinding, so they don't take a slot here.
export function useClientNavTabs({
  nutritionPlanAssignmentId,
  trainingPlanAssignmentId,
}: {
  nutritionPlanAssignmentId: string | null;
  trainingPlanAssignmentId: string | null;
}): NavTab[] {
  const pathname = usePathname();

  return [
    { href: "/client", label: "Přehled", icon: Home, active: pathname === "/client" },
    {
      href: "/client/terminy",
      label: "Termíny",
      icon: CalendarDays,
      active: pathname.startsWith("/client/terminy"),
    },
    {
      href: "/client/mereni",
      label: "Měření",
      icon: LineChart,
      active: pathname.startsWith("/client/mereni"),
    },
    ...(nutritionPlanAssignmentId
      ? [
          {
            href: `/client/plan/${nutritionPlanAssignmentId}`,
            label: "Výživa",
            icon: Apple,
            active: pathname.startsWith("/client/plan"),
          },
        ]
      : []),
    ...(trainingPlanAssignmentId
      ? [
          {
            href: `/client/trenink/${trainingPlanAssignmentId}`,
            label: "Trénink",
            icon: Dumbbell,
            active: pathname.startsWith("/client/trenink"),
          },
        ]
      : []),
  ];
}
