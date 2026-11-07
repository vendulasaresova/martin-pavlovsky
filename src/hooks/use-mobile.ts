import { useMediaQuery } from "@/hooks/use-media-query"

const MOBILE_BREAKPOINT = 768

// Below the md breakpoint. Same subscription as useMediaQuery (no setState in an effect), so it
// stays in sync with the Sheet's responsive side.
export function useIsMobile() {
  return useMediaQuery(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
}
