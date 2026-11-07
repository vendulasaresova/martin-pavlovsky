import { cva } from "class-variance-authority"

// Plain module (no "use client"): Server Components use these too, to give navigation links the
// ToggleGroup look (e.g. the /client/trenink view switch, kept in the URL). Put
// `toggleGroupVariants({ variant })` on the wrapper and `toggleGroupItemVariants({ variant })` on
// each link, with `aria-current="page"` and `data-checked` on the active one.

const toggleGroupVariants = cva("", {
  variants: {
    variant: {
      chip: "flex flex-wrap gap-1.5",
      filter: "flex flex-wrap gap-1",
      segmented: "flex w-fit gap-1 rounded-full bg-muted p-1",
      card: "grid gap-2",
    },
  },
  defaultVariants: { variant: "chip" },
})

// "Selected" is data-checked (single, radio) or data-pressed (multiple, toggle).
const toggleGroupItemVariants = cva(
  "inline-flex cursor-pointer items-center gap-1.5 text-sm transition-colors outline-none select-none focus-visible:ring-3 focus-visible:ring-ring data-disabled:cursor-not-allowed data-disabled:opacity-40 [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        chip: "justify-center rounded-full border px-3 py-1.5",
        // Filters: several on at once (all by default), so "on" must stay quiet: a faint fill with
        // a small check, no border, no shadow. "Off" is plain muted text.
        filter:
          "justify-center gap-1 rounded-full px-2.5 py-1 text-muted-foreground hover:text-foreground data-pressed:bg-muted data-pressed:text-foreground",
        segmented:
          "justify-center rounded-full px-4 py-1.5 text-muted-foreground hover:text-foreground data-checked:bg-background data-checked:font-medium data-checked:text-foreground data-checked:shadow-sm data-pressed:bg-background data-pressed:font-medium data-pressed:text-foreground data-pressed:shadow-sm",
        card: "w-full rounded-xl border border-input px-3 py-2.5 text-left text-muted-foreground hover:bg-muted/50 data-checked:border-foreground data-checked:bg-muted data-checked:text-foreground data-pressed:border-foreground data-pressed:bg-muted data-pressed:text-foreground",
      },
      tone: { default: "", inverse: "" },
    },
    compoundVariants: [
      {
        variant: "chip",
        tone: "default",
        className:
          "border-border text-muted-foreground hover:bg-muted/50 data-checked:border-selected data-checked:bg-selected data-checked:text-selected-foreground data-pressed:border-selected data-pressed:bg-selected data-pressed:text-selected-foreground",
      },
      {
        variant: "chip",
        tone: "inverse",
        className:
          "border-inverse-foreground/25 text-inverse-foreground hover:bg-inverse-foreground/10 data-checked:border-transparent data-checked:bg-inverse-foreground data-checked:text-inverse data-pressed:border-transparent data-pressed:bg-inverse-foreground data-pressed:text-inverse",
      },
    ],
    defaultVariants: { variant: "chip", tone: "default" },
  }
)

export { toggleGroupItemVariants, toggleGroupVariants }
