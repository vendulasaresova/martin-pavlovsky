"use client";

import { usePathname } from "next/navigation";
import {
  CalendarDays,
  CreditCard,
  GraduationCap,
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
    { href: "/admin", label: "Dnes", icon: CalendarDays, active: pathname === "/admin" },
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
  ];
}
