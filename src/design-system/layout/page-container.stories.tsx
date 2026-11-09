import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Card, CardContent } from "@/design-system/molecules/card"
import { PageHeader } from "@/design-system/layout/page-header"
import { PageContainer } from "@/design-system/layout/page-container"

const meta = { title: "Kostra/PageContainer", component: PageContainer, tags: ["!autodocs"] } satisfies Meta
export default meta
type Story = StoryObj

function Page({ zone }: { zone: "client" | "admin" }) {
  return (
    <div data-zone={zone} className="bg-background">
      <PageContainer>
        <PageHeader title="Termíny" description="Šířku, mezery a odsazení stránky určuje zóna." />
        <Card><CardContent>První sekce</CardContent></Card>
        <Card><CardContent>Druhá sekce</CardContent></Card>
      </PageContainer>
    </div>
  )
}

/** Klientská zóna: šířka 5xl, mezi sekcemi 32 px, nahoře a dole 24 px (od sm 40 px). */
export const KlientskaZona: Story = { name: "Klientská zóna", render: () => <Page zone="client" /> }

/** Admin: šířka 7xl, mezi sekcemi 24 px, odsazení dává layout adminu. */
export const Admin: Story = { render: () => <Page zone="admin" /> }

/** Stránka s jedním formulářem (Nový klient, Nová přednáška). */
export const Uzky: Story = {
  name: "Úzký",
  render: () => (
    <div data-zone="admin">
      <PageContainer size="narrow">
        <PageHeader title="Nový klient" />
        <Card><CardContent>Formulář</CardContent></Card>
      </PageContainer>
    </div>
  ),
}
