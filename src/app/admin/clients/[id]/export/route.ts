import { notFound } from "next/navigation";
import type { NextRequest } from "next/server";

import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { getClientDataExport } from "@/lib/db/queries/clients";

// GDPR data-portability export — a full JSON dump of everything the app
// holds about one client, for the admin's "Stáhnout data (JSON)" button on
// the client detail page. getCurrentProvider() redirects unauthenticated
// requests to /login and getClientDataExport scopes to provider_id, so a
// provider can never download another provider's client.
export async function GET(
  _request: NextRequest,
  { params }: RouteContext<"/admin/clients/[id]/export">
) {
  const provider = await getCurrentProvider();
  const { id } = await params;

  const data = await getClientDataExport(id, provider.id);
  if (!data) notFound();

  const filename = `klient-${data.client.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${
    new Date().toISOString().slice(0, 10)
  }.json`;

  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
