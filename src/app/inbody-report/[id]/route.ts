import { notFound, redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { createInbodyReportSignedUrl } from "@/lib/db/mutations/inbody-reports";
import { createClient } from "@/lib/supabase/server";

// Opens one InBody printout — for the admin and the client alike. No
// public link exists (private bucket): the measurement lookup below runs
// under RLS, so it only finds a row the caller may see, and the signed URL
// it redirects to expires within a minute, so a copied link stops working.
export async function GET(
  _request: NextRequest,
  { params }: RouteContext<"/inbody-report/[id]">
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const { data: measurement } = await supabase
    .from("client_inbody_measurements")
    .select("reportPath:report_path")
    .eq("id", id)
    .maybeSingle();
  if (!measurement?.reportPath) notFound();

  redirect(await createInbodyReportSignedUrl(supabase, measurement.reportPath));
}
