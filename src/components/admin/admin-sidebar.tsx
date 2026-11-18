"use client";

import Link from "next/link";
import { ChevronsUpDown, ExternalLink, LogOut } from "lucide-react";

import { Avatar } from "@/design-system/atoms/avatar";
import { Logo } from "@/design-system/atoms/logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/design-system/molecules/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/design-system/organisms/sidebar";
import { useAdminNavTabs, type AdminNavTab } from "./admin-nav-tabs";
import { currentPageProps } from "@/design-system/layout/nav";

// Sections of the menu, by href — the day-to-day work first, the catalogue
// and money below.
const GROUPS: { label: string; hrefs: string[] }[] = [
  { label: "Hlavní", hrefs: ["/admin", "/admin/calendar", "/admin/clients"] },
  { label: "Správa", hrefs: ["/admin/services", "/admin/payments", "/admin/poukazy", "/admin/lectures"] },
];

// Replaces the old AdminNav (desktop pill) + AdminBottomNav (mobile fixed
// pill) pair — the shadcn Sidebar already collapses to an icon rail on
// desktop and to an off-canvas Sheet on mobile (via useIsMobile's md
// breakpoint), so one component now covers both cases.
// Look (Martin, 2026-11): a floating rounded card, wordmark on top, grouped
// items with the active one as a raised white pill, and the signed-in
// provider as a card at the bottom whose menu holds "Odhlásit se".
export function AdminSidebar({
  providerName,
  providerEmail,
  logoutAction,
  attentionCount = 0,
}: {
  providerName: string;
  providerEmail: string;
  logoutAction: () => void;
  // "Vyžaduje pozornost" count (attention.ts) — fetched once in
  // AdminLayout, not here, since this is a client component with no
  // server data access of its own. Shown only on "Přehled" (/admin), the
  // tab that actually lists these items, so it reads as "go look here"
  // rather than a generic unread counter.
  attentionCount?: number;
}) {
  const tabs = useAdminNavTabs();

  return (
    <Sidebar collapsible="icon" variant="floating">
      <SidebarHeader className="px-4 pt-5 pb-3 group-data-[collapsible=icon]:px-2">
        <Link href="/admin" className="flex items-center gap-2.5 overflow-hidden">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-sidebar-primary font-heading text-xs font-semibold text-sidebar-primary-foreground">
            MP
          </span>
          <span className="flex min-w-0 flex-col leading-tight group-data-[collapsible=icon]:hidden">
            <Logo className="truncate text-xs" />
            <span className="text-xs text-muted-foreground">Admin</span>
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent className="gap-1 px-1">
        {GROUPS.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="text-muted-foreground">{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {group.hrefs
                  .map((href) => tabs.find((tab) => tab.href === href))
                  .filter((tab): tab is AdminNavTab => !!tab)
                  .map((tab) => (
                    <NavItem
                      key={tab.href}
                      tab={tab}
                      badge={tab.href === "/admin" ? attentionCount : 0}
                    />
                  ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <SidebarMenuButton
                    size="lg"
                    tooltip={providerName}
                    className="rounded-2xl bg-background px-2 shadow-[0_0_0_1px_var(--sidebar-border)] hover:bg-background group-data-[collapsible=icon]:shadow-none"
                  />
                }
              >
                <Avatar name={providerName} className="size-8 text-xs" />
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className="truncate font-medium text-sidebar-foreground">{providerName}</span>
                  <span className="truncate text-xs text-muted-foreground">{providerEmail}</span>
                </span>
                <ChevronsUpDown className="ml-auto text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-(--anchor-width) min-w-56">
                <DropdownMenuItem render={<Link href="/" target="_blank" />}>
                  <ExternalLink />
                  Otevřít web
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => logoutAction()}>
                  <LogOut />
                  Odhlásit se
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function NavItem({ tab, badge }: { tab: AdminNavTab; badge: number }) {
  const Icon = tab.icon;
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={tab.active}
        tooltip={tab.label}
        render={<Link href={tab.href} {...currentPageProps(tab.active)} />}
      >
        <Icon strokeWidth={1.75} />
        <span>{tab.label}</span>
        {badge > 0 && (
          <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-2xs font-medium text-white group-data-[collapsible=icon]:absolute group-data-[collapsible=icon]:-top-1 group-data-[collapsible=icon]:-right-1 group-data-[collapsible=icon]:ml-0 group-data-[collapsible=icon]:h-4 group-data-[collapsible=icon]:min-w-4 group-data-[collapsible=icon]:px-0.5">
            {badge > 9 ? "9+" : badge}
          </span>
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
