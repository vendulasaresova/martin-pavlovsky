import { notFound } from "next/navigation";
import { ChefHat } from "lucide-react";

import { RecipeBrowser } from "@/components/client/recipe-browser";
import { PageContainer } from "@/design-system/layout/page-container";
import { PageHeader } from "@/design-system/layout/page-header";
import { EmptyState } from "@/design-system/molecules/empty-state";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getClientRecipesByMeal } from "@/lib/db/queries/client-recipes";

// Recepty: every library recipe that fits this client, grouped by the
// jídla of their plan. The same recipe can show under two jídla, each time
// with that jídlo's grams.
export default async function ClientRecipesPage({ params }: PageProps<"/client/plan/[assignmentId]/recepty">) {
  await getCurrentClient();
  const { assignmentId } = await params;
  const meals = await getClientRecipesByMeal(assignmentId);
  if (!meals) notFound();
  const withRecipes = meals.filter((meal) => meal.recipes.length > 0);

  return (
    <PageContainer>
      <PageHeader
        back={{ href: `/client/plan/${assignmentId}`, label: "Zpět na plán" }}
        eyebrow="Výživa"
        title="Recepty"
        description="Jídla složená podle tvého plánu. Množství jsou spočítaná přímo pro tebe."
      />

      {withRecipes.length === 0 ? (
        <EmptyState variant="card" icon={<ChefHat strokeWidth={1.5} />} title="Recepty připravuju">
          Brzy tu najdeš jídla podle svého plánu.
        </EmptyState>
      ) : (
        <RecipeBrowser assignmentId={assignmentId} meals={withRecipes} />
      )}
    </PageContainer>
  );
}
