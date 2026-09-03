import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

// Shared chrome for the whole public site. The root layout only sets up
// <html>/<body> + ThemeProvider; this wraps every page under
// src/app/(marketing) with the same header and footer so the pages
// themselves only ever describe their own content.
export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="flex flex-1 flex-col">{children}</main>
      <SiteFooter />
    </div>
  );
}
