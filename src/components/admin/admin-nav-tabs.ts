"use client";

import { usePathname } from "next/navigation";
import {
  CalendarDays,
  CreditCard,
  Gift,
  GraduationCap,
  LayoutDashboard,
  Tags,
  Users,
  type LucideIcon,
} from "lucide-react";

export type AdminNavTab = {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
};

// Shared between AdminNav (header, md+) and AdminBottomNav (fixed pill,
// below md) so both navs always list the same sections in the same order —
// same split as the client zone's nav-tabs.ts.
export function useAdminNavTabs(): AdminNavTab[] {
  const pathname = usePathname();

  return [
    {
      href: "/admin",
      label: "Přehled",
      icon: LayoutDashboard,
      active: pathname === "/admin",
    },
    {
      href: "/admin/calendar",
      label: "Kalendář",
      icon: CalendarDays,
      active: pathname.startsWith("/admin/calendar"),
    },
    {
      href: "/admin/clients",
      label: "Klienti",
      icon: Users,
      active: pathname.startsWith("/admin/clients"),
    },
    {
      href: "/admin/services",
      label: "Služby",
      icon: Tags,
      active: pathname.startsWith("/admin/services"),
    },
    {
      href: "/admin/payments",
      label: "Platby",
      icon: CreditCard,
      active: pathname.startsWith("/admin/payments"),
    },
    {
      href: "/admin/lectures",
      label: "Přednášky",
      icon: GraduationCap,
      active: pathname.startsWith("/admin/lectures"),
    },
    {
      href: "/admin/poukazky",
      label: "Poukázky",
      icon: Gift,
      active: pathname.startsWith("/admin/poukazky"),
    },
  ];
}
