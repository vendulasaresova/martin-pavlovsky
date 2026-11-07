import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { TextLink } from "@/design-system/atoms/text-link"

const meta = {
  title: "Atomy/Text a navigace/TextLink",
  component: TextLink,
  args: { href: "/cookies", children: "Více informací" },
  argTypes: { variant: { control: "select", options: ["inline", "quiet"] } },
} satisfies Meta<typeof TextLink>

export default meta
type Story = StoryObj<typeof meta>

/** Odkaz uprostřed věty: podtržený, v barvě okolního textu. */
export const VeVětě: Story = {
  render: (args) => (
    <p className="max-w-md text-sm text-muted-foreground">
      Analytické cookies mi pomáhají zjistit, jak web používáš. <TextLink {...args} />
    </p>
  ),
}

/** Samostatný vedlejší odkaz: tlumený, při najetí ztmavne. */
export const Tichý: Story = { args: { variant: "quiet", href: "/zapomenute-heslo", children: "Zapomenuté heslo?" } }
