import type { Metadata } from "next";

import { IntakeWizard } from "@/components/client/intake-wizard";
import { BackLink } from "@/design-system/atoms/back-link";
import { PageContainer } from "@/design-system/layout/page-container";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getMyAnamnesis } from "@/lib/db/queries/anamnesis";

export const metadata: Metadata = { title: "Vstupní anamnéza" };

// The intake questionnaire on a page of its own, one form, step by step.
// Opened from the overview's prompt, the notifications and the profile
// („Něco o mě“); resumes from the saved draft, and goes back to the
// overview once sent.
export default async function AnamnesisPage() {
  const client = await getCurrentClient();
  const anamnesis = await getMyAnamnesis(client.id);

  return (
    <PageContainer className="flex-1">
      <BackLink href="/client">Přehled</BackLink>
      <IntakeWizard existing={anamnesis} doneHref="/client" />
    </PageContainer>
  );
}
