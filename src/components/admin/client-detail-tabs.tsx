"use client";

import { Tabs, TabsList, TabsPanel, TabsTab } from "@/design-system/molecules/tabs";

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
  setkani,
  objednavky,
  nastaveni,
}: {
  initialTab: string;
  prehled: React.ReactNode;
  vyziva: React.ReactNode;
  trenink: React.ReactNode;
  mereni: React.ReactNode;
  setkani: React.ReactNode;
  objednavky: React.ReactNode;
  nastaveni: React.ReactNode;
}) {
  return (
    <Tabs key={initialTab} defaultValue={initialTab}>
      <TabsList>
        <TabsTab value="prehled">Přehled</TabsTab>
        <TabsTab value="vyziva">Výživový plán</TabsTab>
        <TabsTab value="trenink">Trénink</TabsTab>
        <TabsTab value="mereni">Měření</TabsTab>
        <TabsTab value="setkani">Termíny</TabsTab>
        <TabsTab value="objednavky">Objednávky</TabsTab>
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
      <TabsPanel value="setkani" className="flex flex-col gap-6">
        {setkani}
      </TabsPanel>
      <TabsPanel value="objednavky" className="flex flex-col gap-6">
        {objednavky}
      </TabsPanel>
      <TabsPanel value="nastaveni" className="flex flex-col gap-6">
        {nastaveni}
      </TabsPanel>
    </Tabs>
  );
}
