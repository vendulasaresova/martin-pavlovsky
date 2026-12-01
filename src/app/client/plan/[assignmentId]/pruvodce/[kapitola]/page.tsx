import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { findGuideChapter } from "@/content/vyziva";
import { LinkButton } from "@/design-system/atoms/link-button";
import { PageContainer } from "@/design-system/layout/page-container";
import { PageHeader } from "@/design-system/layout/page-header";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getNutritionPlan } from "@/lib/db/queries/nutrition";

// One Průvodce výživou chapter: its .mdx (src/content/vyziva/<slug>.mdx,
// styled via src/mdx-components.tsx) plus Předchozí / Další in the order of
// GUIDE_PARTS. Only slugs listed there resolve — anything else is a 404,
// which also keeps the dynamic import below to known files.
export default async function NutritionGuideChapterPage({
  params,
}: PageProps<"/client/plan/[assignmentId]/pruvodce/[kapitola]">) {
  await getCurrentClient();
  const { assignmentId, kapitola } = await params;

  const found = findGuideChapter(kapitola);
  if (!found) notFound();
  if (!(await getNutritionPlan(assignmentId))) notFound();

  const { chapter, part, previous, next } = found;
  const { default: Content } = await import(`@/content/vyziva/${chapter.slug}.mdx`);
  const guideHref = `/client/plan/${assignmentId}/pruvodce`;

  return (
    <PageContainer>
      <PageHeader
        back={{ href: guideHref, label: "Průvodce výživou" }}
        eyebrow={part.title}
        title={chapter.title}
      />

      <article>
        <Content />
      </article>

      {/* Plain design-system buttons, like the rest of the zone: outline
          "Předchozí" left, the filled next step (named) right. */}
      <nav
        aria-label="Další kapitoly"
        className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
      >
        {previous ? (
          <LinkButton href={`${guideHref}/${previous.slug}`} variant="outline" size="xl" className="w-full sm:w-auto">
            <ChevronLeft aria-hidden />
            Předchozí
          </LinkButton>
        ) : (
          <span className="hidden sm:block" />
        )}
        <LinkButton
          href={next ? `${guideHref}/${next.slug}` : `/client/plan/${assignmentId}`}
          size="xl"
          className="w-full sm:ml-auto sm:w-auto"
        >
          {next ? `Další: ${next.title}` : "Zpět na plán"}
          <ChevronRight aria-hidden />
        </LinkButton>
      </nav>
    </PageContainer>
  );
}
