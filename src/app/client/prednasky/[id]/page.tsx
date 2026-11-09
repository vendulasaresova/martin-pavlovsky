import { notFound } from "next/navigation";

import { LectureDetail } from "@/components/lecture-detail";
import { FeatureList } from "@/design-system/molecules/feature-list";
import { PageContainer } from "@/design-system/layout/page-container";
import { PageHeader } from "@/design-system/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/design-system/molecules/card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getLectureDetail } from "@/lib/lecture-detail";
import { LECTURE_TYPE_LABEL } from "@/lib/lecture-labels";

// Client-zone twin of the public /prednasky/[id] page: the same LectureDetail
// body under the client zone's own frame (PageHeader with a back link, the
// takeaways in a card) instead of the marketing site's hero and bands.
export default async function ClientLecturePage({
  params,
}: PageProps<"/client/prednasky/[id]">) {
  const client = await getCurrentClient();
  const { id } = await params;

  const data = await getLectureDetail(id, client);
  if (!data) notFound();
  const { lecture } = data;

  return (
    <PageContainer>
      <PageHeader
        back={{ href: "/client/prednasky", label: "Přednášky a workshopy" }}
        eyebrow={LECTURE_TYPE_LABEL[lecture.type]}
        title={lecture.title}
        description={lecture.description}
      />

      <LectureDetail data={data} isLoggedIn />

      {lecture.takeaways.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Co si z toho odneseš?</CardTitle>
          </CardHeader>
          <CardContent>
            <FeatureList items={lecture.takeaways} className="grid max-w-none gap-3 sm:grid-cols-2" />
          </CardContent>
        </Card>
      )}
    </PageContainer>
  );
}
