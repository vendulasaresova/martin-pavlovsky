import { Analytics } from "@/components/site/analytics";
import { CookieConsent } from "@/components/site/cookie-consent";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { clarityProjectId, gaMeasurementId } from "@/lib/env";
import { ZoneMarker } from "@/design-system/layout/zone-marker";

// Shared chrome for the whole public site. The root layout only sets up
// <html>/<body> + ThemeProvider; this wraps every page under
// src/app/(marketing) with the same header and footer so the pages
// themselves only ever describe their own content. Analytics + the consent
// bar live here (not in the root layout) so the client zone and admin are
// never measured.
export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div data-zone="web" className="flex flex-1 flex-col">
        <ZoneMarker zone="web" />
      <SiteHeader />
      <main className="flex flex-1 flex-col">{children}</main>
      <SiteFooter />
      <CookieConsent />
      <Analytics gaId={gaMeasurementId()} clarityId={clarityProjectId()} />
    </div>
  );
}
