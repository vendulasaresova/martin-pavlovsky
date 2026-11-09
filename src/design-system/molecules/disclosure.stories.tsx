import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { DisclosureButton } from "@/design-system/atoms/disclosure-button"
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/design-system/molecules/accordion"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/design-system/molecules/collapsible"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/design-system/molecules/tabs"

const meta = { title: "Molekuly/Obsah/Rozbalování a záložky", tags: ["!autodocs"] } satisfies Meta

export default meta

/** Seznam rozbalovacích položek (výživový plán, FAQ). */
export const Accordion_: StoryObj = {
  name: "Accordion",
  render: () => (
    <Accordion className="max-w-md">
      {["Snídaně", "Oběd", "Večeře"].map((meal) => (
        <AccordionItem key={meal} value={meal}>
          <AccordionTrigger>{meal}</AccordionTrigger>
          <AccordionPanel>Ovesná kaše s ovocem, bílý jogurt, ořechy.</AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
  ),
}

/** Jedna rozbalovací část se spouštěčem `DisclosureButton`. */
/** Varianta pro web: řádky oddělené linkou, velký popisek, plus se při otevření otočí na křížek. Časté dotazy a seznam služeb. */
export const AccordionWeb: StoryObj = {
  name: "Accordion (web)",
  render: () => (
    <div className="max-w-2xl">
      <Accordion variant="web" defaultValue={["0"]}>
        <AccordionItem value="0">
          <AccordionTrigger>Nikdy jsem pořádně necvičila. Není to pro pokročilé?</AccordionTrigger>
          <AccordionPanel>
            <p className="max-w-xl text-muted-foreground">Naopak. Většina klientů začíná od nuly nebo po delší pauze.</p>
          </AccordionPanel>
        </AccordionItem>
        <AccordionItem value="1">
          <AccordionTrigger>Kolik času mi trénink zabere?</AccordionTrigger>
          <AccordionPanel>
            <p className="max-w-xl text-muted-foreground">Trénink trvá 75 minut, většinou dvakrát týdně.</p>
          </AccordionPanel>
        </AccordionItem>
      </Accordion>
    </div>
  ),
}

export const Collapsible_: StoryObj = {
  name: "Collapsible",
  render: () => (
    <Collapsible className="flex flex-col gap-2">
      <CollapsibleTrigger render={<DisclosureButton />}>Starší plány (2)</CollapsibleTrigger>
      <CollapsiblePanel>
        <ul className="text-sm">
          <li>Plán na jaro 2026</li>
          <li>Plán na zimu 2025</li>
        </ul>
      </CollapsiblePanel>
    </Collapsible>
  ),
}

/** Záložky přepínají panely na stránce (detail klienta v adminu). */
export const Tabs_: StoryObj = {
  name: "Tabs",
  render: () => (
    <Tabs defaultValue="prehled">
      <TabsList>
        <TabsTab value="prehled">Přehled</TabsTab>
        <TabsTab value="mereni">Měření</TabsTab>
        <TabsTab value="terminy">Termíny</TabsTab>
      </TabsList>
      <TabsPanel value="prehled" className="pt-4 text-sm">Souhrn klienta.</TabsPanel>
      <TabsPanel value="mereni" className="pt-4 text-sm">Grafy a tabulky měření.</TabsPanel>
      <TabsPanel value="terminy" className="pt-4 text-sm">Nadcházející a proběhlé termíny.</TabsPanel>
    </Tabs>
  ),
}
