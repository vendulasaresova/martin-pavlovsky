import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The brand type scale (--text-* in styles/brand.css) isn't a Tailwind default, so tailwind-merge
// would read `text-h3` / `text-caption` as colors and drop them next to `text-muted-foreground`.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["display", "h1", "h2", "h3", "body", "caption", "micro"],
      // Density-aware sizes (--size-control* in styles/brand.css), so `h-8` replaces `h-control`.
      spacing: ["control", "control-sm", "control-lg"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
