import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { DisclosureButton } from "@/design-system/atoms/disclosure-button"

const meta = {
  title: "Atomy/Text a navigace/DisclosureButton",
  component: DisclosureButton,
  args: { children: "Zobrazit další (3)", expanded: false },
} satisfies Meta<typeof DisclosureButton>

export default meta

export const Výchozí: StoryObj<typeof meta> = {}

const ROWS = ["12. 11. · 82,4 kg", "5. 11. · 83,0 kg", "29. 10. · 83,6 kg", "22. 10. · 84,1 kg"]

function History() {
  const [expanded, setExpanded] = useState(false)
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-1 text-sm">
        {(expanded ? ROWS : ROWS.slice(0, 2)).map((row) => (
          <li key={row}>{row}</li>
        ))}
      </ul>
      <DisclosureButton expanded={expanded} onClick={() => setExpanded((v) => !v)}>
        {expanded ? "Skrýt starší" : "Zobrazit starší (2)"}
      </DisclosureButton>
    </div>
  )
}

/** Odkryje zbytek seznamu. Samostatně s `expanded`, nebo jako spouštěč `Collapsible`. */
export const VSeznamu: StoryObj<typeof meta> = { render: () => <History /> }
