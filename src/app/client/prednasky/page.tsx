import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { LectureCard } from "@/components/lecture-card";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import {
  getClientRegisteredLectureIds,
  getPublishedUpcomingLectures,
} from "@/lib/db/queries/lectures";

// Same photo-forward LectureCard as the public "Přednášky a workshopy"
// section (src/components/site/next-lecture.tsx) — one visual language
// instead of a plainer client-zone-only treatment. Unlike the homepage
// teaser this page doesn't cap/expand (it's already the full listing), and
// each card knows the client's own registration status up front.
export default async function ClientPrednaskyPage() {
  const client = await getCurrentClient();
  const [lectures, registeredIds] = await Promise.all([
    getPublishedUpcomingLectures(),
    getClientRegisteredLectureIds(client.id),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 py-6 sm:py-10">
      <div className="flex flex-col gap-4">
        <Link
          href="/client"
          className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Přehled
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Přednášky a workshopy
        </h1>
      </div>

      {lectures.length === 0 ? (
        <Card className="rounded-2xl border-dashed">
          <CardContent className="text-sm text-muted-foreground">
            Momentálně není naplánovaná žádná přednáška ani workshop.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lectures.map((lecture) => (
            <LectureCard
              key={lecture.id}
              lecture={lecture}
              href={`/client/prednasky/${lecture.id}`}
              isRegistered={registeredIds.has(lecture.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
