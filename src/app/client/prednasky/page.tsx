
import { LectureCard } from "@/components/lecture-card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import {
  getClientRegisteredLectureIds,
  getPublishedUpcomingLectures,
} from "@/lib/db/queries/lectures";
import { EmptyState } from "@/design-system/molecules/empty-state";
import { PageHeader } from "@/design-system/layout/page-header";
import { PageContainer } from "@/design-system/layout/page-container";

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
    <PageContainer>
      <PageHeader back={{ href: "/client", label: "Přehled" }} title="Přednášky a workshopy" />

      {lectures.length === 0 ? (
        <EmptyState variant="card">
            Momentálně není naplánovaná žádná přednáška ani workshop.
          </EmptyState>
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
    </PageContainer>
  );
}
