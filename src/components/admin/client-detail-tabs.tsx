"use client";

import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";

// Uncontrolled base-ui tabs — switching tabs client-side never touches the
// URL. The `key={initialTab}` forces a remount whenever the *server* hands
// down a different initialTab (e.g. after a tab-scoped server action
// redirects with ?tab=...), since Next.js soft-navigation otherwise keeps
// this client component mounted and ignores the new defaultValue.
export function ClientDetailTabs({
  initialTab,
  prehled,
  vyziva,
  trenink,
  mereni,
  konzultace,
  nastaveni,
}: {
  initialTab: string;
  prehled: React.ReactNode;
  vyziva: React.ReactNode;
  trenink: React.ReactNode;
  mereni: React.ReactNode;
  konzultace: React.ReactNode;
  nastaveni: React.ReactNode;
}) {
  return (
    <Tabs key={initialTab} defaultValue={initialTab}>
      <TabsList>
        <TabsTab value="prehled">Přehled</TabsTab>
        <TabsTab value="vyziva">Výživa</TabsTab>
        <TabsTab value="trenink">Trénink</TabsTab>
        <TabsTab value="mereni">Měření</TabsTab>
        <TabsTab value="konzultace">Konzultace</TabsTab>
        <TabsTab value="nastaveni">Nastavení</TabsTab>
      </TabsList>
      <TabsPanel value="prehled" className="flex flex-col gap-6">
        {prehled}
      </TabsPanel>
      <TabsPanel value="vyziva" className="flex flex-col gap-6">
        {vyziva}
      </TabsPanel>
      <TabsPanel value="trenink" className="flex flex-col gap-6">
        {trenink}
      </TabsPanel>
      <TabsPanel value="mereni" className="flex flex-col gap-6">
        {mereni}
      </TabsPanel>
      <TabsPanel value="konzultace" className="flex flex-col gap-6">
        {konzultace}
      </TabsPanel>
      <TabsPanel value="nastaveni" className="flex flex-col gap-6">
        {nastaveni}
      </TabsPanel>
    </Tabs>
  );
}
