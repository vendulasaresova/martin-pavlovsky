"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";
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
} from "@/components/ui/sidebar";
import { useAdminNavTabs } from "./admin-nav-tabs";

// Replaces the old AdminNav (desktop pill) + AdminBottomNav (mobile fixed
// pill) pair — the shadcn Sidebar already collapses to an icon rail on
// desktop and to an off-canvas Sheet on mobile (via useIsMobile's md
// breakpoint), so one component now covers both cases.
export function AdminSidebar({
  providerName,
  logoutAction,
}: {
  providerName: string;
  logoutAction: () => void;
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
                return (
                  <SidebarMenuItem key={tab.href}>
                    <SidebarMenuButton
                      isActive={tab.active}
                      tooltip={tab.label}
                      render={<Link href={tab.href} />}
                    >
                      <Icon />
                      <span>{tab.label}</span>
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
