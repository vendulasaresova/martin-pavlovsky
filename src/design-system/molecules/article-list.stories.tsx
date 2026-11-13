import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { ArticleList, ArticleListItem } from "@/design-system/molecules/article-list"

const meta = { title: "Molekuly/Obsah/ArticleList", tags: ["!autodocs"] } satisfies Meta

export default meta

/**
 * Obsah knížky (Průvodce výživou): články jedné části pod sebou v jedné kartě, očíslované
 * v pořadí celého průvodce. Pro termíny, objednávky a jiné záznamy je `ItemList` / `ListItem`.
 */
export const Obsah: StoryObj = {
  render: () => (
    <section className="flex max-w-3xl flex-col gap-3">
      <h2 className="text-h2">Makroživiny</h2>
      <ArticleList>
        <ArticleListItem
          href="#"
          number={5}
          title="Sacharidy"
          description="Hlavní zdroj energie: kolik jich jíst a které vybírat."
          minutes={4}
        />
        <ArticleListItem
          href="#"
          number={6}
          title="Bílkoviny"
          description="Stavební materiál těla, který nejlépe zasytí."
          minutes={3}
        />
        <ArticleListItem
          href="#"
          number={7}
          title="Tuky"
          description="Proč je potřebuješ a které tuky jsou ty dobré."
          minutes={3}
        />
      </ArticleList>
    </section>
  ),
}
