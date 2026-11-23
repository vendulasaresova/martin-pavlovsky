import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Alert } from "@/design-system/molecules/alert"

const meta = {
  title: "Molekuly/Zpětná vazba/Alert",
  component: Alert,
  args: { children: "Termín se nepodařilo rezervovat. Zkus to prosím znovu." },
  argTypes: { variant: { control: "select", options: ["destructive", "warning", "success", "info"] } },
} satisfies Meta<typeof Alert>

export default meta
type Story = StoryObj<typeof meta>

/** Chyba po odeslání. Čtečka ji ohlásí hned (`role="alert"`). */
export const Výchozí: Story = {}

/** Vždy ikona + text, nikdy jen barva. */
export const Varianty: Story = {
  render: () => (
    <div className="flex max-w-md flex-col gap-3">
      <Alert>Termín se nepodařilo rezervovat. Zkus to prosím znovu.</Alert>
      <Alert variant="warning">Platba čeká na potvrzení, termín držím 24 hodin.</Alert>
      <Alert variant="success">Odkaz do klientské zóny jsem ti poslal na e-mail.</Alert>
      <Alert variant="info">Změny se uloží až po kliknutí na Uložit.</Alert>
    </div>
  ),
}

/** Zavíratelná, např. chyba z adminové akce (`ErrorBanner`). */
export const Zavíratelná: Story = { args: { onDismiss: () => {} } }

/** S nadpisem: přátelská poznámka, ne pokyn (např. v objednávce výživového plánu). */
export const SNadpisem: Story = {
  args: {
    variant: "info",
    title: "Dobré vědět",
    children:
      "Po objednávce si založíš přístup do klientské zóny a v klidu tam vyplníš vstupní anamnézu. Stačí, když ji budu mít nejpozději 24 hodin před úvodní konzultací.",
  },
}
