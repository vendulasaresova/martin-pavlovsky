import { notFound } from "next/navigation";
import type { NextRequest } from "next/server";

import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { getLectureById, getRegistrationsForLecture } from "@/lib/db/queries/lectures";
import { formatCzechDayMonth } from "@/lib/date";

function csvEscape(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

// Sign-in-sheet export for one lecture — jméno/e-mail/telefon/datum
// přihlášení, one row per registrant. getCurrentProvider() redirects
// unauthenticated requests to /login; getLectureById scopes to
// provider_id, so a provider can never export another provider's lecture.
export async function GET(
  _request: NextRequest,
  { params }: RouteContext<"/admin/lectures/[id]/export">
) {
  const provider = await getCurrentProvider();
  const { id } = await params;

  const lecture = await getLectureById(id, provider.id);
  if (!lecture) notFound();

  const registrations = await getRegistrationsForLecture(id);

  const header = ["Jméno", "E-mail", "Telefon", "Přihlášen(a)"];
  const rows = registrations.map((r) => [
    r.name,
    r.email,
    r.phone ?? "",
    formatCzechDayMonth(new Date(r.registeredAt)),
  ]);
  const csv = [header, ...rows]
    .map((row) => row.map((cell) => csvEscape(cell)).join(","))
    .join("\n");

  const filename = `prihlaseni-${lecture.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.csv`;

  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
