import { notFound } from "next/navigation";

import { GUIDE_CHAPTERS, GUIDE_PARTS } from "@/content/vyziva";
import { ArticleList, ArticleListItem } from "@/design-system/molecules/article-list";
import { PageContainer } from "@/design-system/layout/page-container";
import { PageHeader } from "@/design-system/layout/page-header";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getNutritionPlan } from "@/lib/db/queries/nutrition";

// Průvodce výživou — overview of all chapters (src/content/vyziva), reached
// from the "Průvodce výživou" card on the client's plan. Same access check
// as the plan itself: only a client who can see this plan gets its guide.
export default async function NutritionGuidePage({
  params,
}: PageProps<"/client/plan/[assignmentId]/pruvodce">) {
  await getCurrentClient();
  const { assignmentId } = await params;
  if (!(await getNutritionPlan(assignmentId))) notFound();

  return (
    <PageContainer>
      <PageHeader
        back={{ href: `/client/plan/${assignmentId}`, label: "Zpět na plán" }}
        eyebrow="Výživa"
        title="Průvodce výživou"
        description="Teorie k tvému plánu: proč funguje, jak s ním pracovat a co dalšího ovlivňuje tvoje výsledky. Čti v libovolném pořadí."
      />

      {GUIDE_PARTS.map((part) => (
        <section key={part.title} className="flex flex-col gap-3">
          <h2 className="text-h2 text-foreground">{part.title}</h2>
          <ArticleList>
            {part.chapters.map((chapter) => (
              <ArticleListItem
                key={chapter.slug}
                href={`/client/plan/${assignmentId}/pruvodce/${chapter.slug}`}
                number={GUIDE_CHAPTERS.indexOf(chapter) + 1}
                title={chapter.title}
                description={chapter.description}
                minutes={chapter.minutes}
              />
            ))}
          </ArticleList>
        </section>
      ))}
    </PageContainer>
  );
}
