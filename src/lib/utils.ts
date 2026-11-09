import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// The type roles (text-display/headline/h1–h4, src/design-system/tokens/typography.css) aren't Tailwind
// defaults, so tailwind-merge would read them as colors and drop them next to text-foreground.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["display", "headline", "h1", "h2", "h3", "h4", "2xs"] }],
      tracking: [{ tracking: ["eyebrow"] }],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
