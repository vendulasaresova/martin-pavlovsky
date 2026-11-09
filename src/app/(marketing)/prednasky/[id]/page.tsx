import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/site/json-ld";
import { FeatureList } from "@/design-system/molecules/feature-list";
import { PageHero } from "@/design-system/layout/page-hero";
import { Section } from "@/design-system/layout/section";
import { getOptionalCurrentClient } from "@/lib/auth/get-current-client";
import { getPublishedLectureById } from "@/lib/db/queries/lectures";
import { getLectureDetail } from "@/lib/lecture-detail";
import { LectureDetail } from "@/components/lecture-detail";
import { breadcrumbJsonLd, lectureJsonLd } from "@/lib/structured-data";
import { LECTURE_TYPE_LABEL } from "@/lib/lecture-labels";

export async function generateMetadata({
  params,
}: PageProps<"/prednasky/[id]">): Promise<Metadata> {
  const { id } = await params;
  const lecture = await getPublishedLectureById(id);
  if (!lecture) return {};

  return {
    title: lecture.title,
    description:
      lecture.description ?? `${LECTURE_TYPE_LABEL[lecture.type]}, ${lecture.location}`,
    alternates: { canonical: `/prednasky/${lecture.id}` },
    // Replaces the site-wide photo with the lecture's own when it has one.
    // Repeats locale/siteName: a page-level openGraph object replaces the
    // root layout's instead of merging with it.
    ...(lecture.imageUrl
      ? {
          openGraph: {
            type: "website",
            locale: "cs_CZ",
            siteName: "Martin Pavlovský",
            images: [{ url: lecture.imageUrl, alt: lecture.title }],
          },
        }
      : {}),
  };
}

// Full-info + registration page for one lecture/workshop — what used to be
// a dialog triggered straight from the homepage's card grid (LectureCard)
// now lives here instead, at a linkable URL, with room for the date/place/
// price detail a card can't fit and, for a paid lecture, a way to actually
// pay (see LectureRegistrationPanel). Reachable signed out; doesn't require
// the lecture to still be upcoming (a shared link shouldn't 404 once the
// event starts — the panel just shows registration as closed instead).
export default async function LecturePage({
  params,
}: PageProps<"/prednasky/[id]">) {
  const { id } = await params;
  const client = await getOptionalCurrentClient();
  const data = await getLectureDetail(id, client);
  if (!data) notFound();
  const { lecture } = data;

  return (
    <>
      <JsonLd
        data={[
          lectureJsonLd(lecture),
          breadcrumbJsonLd([
            { name: lecture.title, path: `/prednasky/${lecture.id}` },
          ]),
        ]}
      />
      <PageHero
        eyebrow={LECTURE_TYPE_LABEL[lecture.type]}
        title={lecture.title}
        lead={lecture.description}
      />

      <Section>
        <LectureDetail data={data} isLoggedIn={!!client} />
      </Section>

      {lecture.takeaways.length > 0 && (
        <Section eyebrow="Náplň" title="Co si z toho odneseš?">
          <FeatureList items={lecture.takeaways} className="grid max-w-none sm:grid-cols-2" />
        </Section>
      )}
    </>
  );
}
