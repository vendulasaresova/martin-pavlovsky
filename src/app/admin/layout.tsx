import type { Metadata } from "next";
import { logout } from "@/app/login/actions";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/design-system/organisms/sidebar";
import { Toaster } from "@/design-system/organisms/toast";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { getAttentionItems } from "@/lib/db/queries/attention";
import { ZoneMarker } from "@/design-system/layout/zone-marker";
// Private / internal, never in search results.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// Left sidebar (desktop icon-collapsible rail, off-canvas Sheet below md).
// data-zone="admin" sets the page frame (width 7xl, gap between sections) that
// every page's PageContainer reads; a single form goes narrow (size="narrow").
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const provider = await getCurrentProvider();
  // Runs on every admin page, not just /admin itself — the whole point of
  // a sidebar badge is that it's visible no matter where you are. See
  // attention.ts's own comment on the extra-queries trade-off that implies.
  const attention = await getAttentionItems(provider.id);

  return (
    <SidebarProvider>
      <AdminSidebar
        providerName={provider.name}
        providerEmail={provider.email}
        logoutAction={logout}
        attentionCount={attention.length}
      />
      {/* min-w-0: as a flex item next to the sidebar, the inset would
          otherwise grow to its content's min-content width — a nowrap
          `truncate` span with a % max-width (e.g. the note preview in the
          client Termíny tab) has no resolvable cap during that intrinsic
          pass, so its full text width stretched the whole page sideways. */}
      <SidebarInset data-zone="admin" className="min-w-0">
        <ZoneMarker zone="admin" />
        <header className="sticky top-0 z-40 flex items-center gap-2 bg-background/90 px-4 py-4 backdrop-blur-sm supports-backdrop-filter:bg-background/70 sm:px-6">
          <SidebarTrigger />
        </header>
        <main className="flex flex-1 flex-col px-4 py-8 sm:px-6">{children}</main>
      </SidebarInset>
      <Toaster />
    </SidebarProvider>
  );
}
