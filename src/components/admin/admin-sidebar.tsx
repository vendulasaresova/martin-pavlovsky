"use client";

import Link from "next/link";

import { Button } from "@/design-system/atoms/button";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/design-system/organisms/sidebar";
import { useAdminNavTabs } from "./admin-nav-tabs";
import { currentPageProps } from "@/design-system/layout/nav";

// Replaces the old AdminNav (desktop pill) + AdminBottomNav (mobile fixed
// pill) pair — the shadcn Sidebar already collapses to an icon rail on
// desktop and to an off-canvas Sheet on mobile (via useIsMobile's md
// breakpoint), so one component now covers both cases.
export function AdminSidebar({
  providerName,
  logoutAction,
  attentionCount = 0,
}: {
  providerName: string;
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
    <Sidebar collapsible="icon">
      <SidebarHeader className="gap-0.5 px-3 pt-3">
        <Eyebrow className="px-0.5 group-data-[collapsible=icon]:hidden">Admin</Eyebrow>
        <span className="truncate px-0.5 text-sm font-semibold text-sidebar-foreground group-data-[collapsible=icon]:hidden">
          {providerName}
        </span>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const showBadge = tab.href === "/admin" && attentionCount > 0;
                return (
                  <SidebarMenuItem key={tab.href}>
                    <SidebarMenuButton
                      isActive={tab.active}
                      tooltip={tab.label}
                      render={<Link href={tab.href} {...currentPageProps(tab.active)} />}
                    >
                      <Icon />
                      <span>{tab.label}</span>
                      {showBadge && (
                        <span
                          className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-medium text-white group-data-[collapsible=icon]:absolute group-data-[collapsible=icon]:-top-1 group-data-[collapsible=icon]:-right-1 group-data-[collapsible=icon]:ml-0 group-data-[collapsible=icon]:h-4 group-data-[collapsible=icon]:min-w-4 group-data-[collapsible=icon]:px-0.5 group-data-[collapsible=icon]:text-[10px]"
                        >
                          {attentionCount > 9 ? "9+" : attentionCount}
                        </span>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <form action={logoutAction}>
          <Button
            type="submit"
            variant="outline"
            size="sm"
            className="w-full group-data-[collapsible=icon]:hidden"
          >
            Odhlásit se
          </Button>
        </form>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
