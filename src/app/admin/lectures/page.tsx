import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import {
  getLecturesForProvider,
  getRegistrationCountsForLectures,
} from "@/lib/db/queries/lectures";
import { LinkButton } from "@/design-system/atoms/link-button";
import { PageHeader } from "@/design-system/layout/page-header";
import { ItemList } from "@/design-system/molecules/list-item";
import { EmptyState } from "@/design-system/molecules/empty-state";
import { LectureListItem } from "@/components/admin/lecture-list-item";
import { PageContainer } from "@/design-system/layout/page-container";

export default async function AdminLecturesPage() {
  const provider = await getCurrentProvider();
  const lectures = await getLecturesForProvider(provider.id);
  const registrationCounts = await getRegistrationCountsForLectures(
    lectures.map((lecture) => lecture.id)
  );

  return (
    <PageContainer>
      <PageHeader
        title="Přednášky a workshopy"
        actions={
          <>
            <LinkButton href="/admin/lectures/new" size="sm">
              + Nová přednáška
            </LinkButton>
          </>
        }
      />

      {lectures.length === 0 ? (
        <EmptyState variant="card">Zatím žádná přednáška ani workshop.</EmptyState>
      ) : (
        <ItemList variant="divided">
          {lectures.map((lecture) => (
            <LectureListItem
              key={lecture.id}
              lecture={lecture}
              registrations={registrationCounts.get(lecture.id) ?? 0}
            />
          ))}
        </ItemList>
      )}
    </PageContainer>
  );
}
