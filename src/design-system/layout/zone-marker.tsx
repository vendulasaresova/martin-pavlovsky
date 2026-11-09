"use client"

import { useEffect } from "react"

/**
 * Puts the zone on <html> as well as on the zone's layout wrapper, so sheets, dialogs and menus
 * portalled to <body> get the zone's density (tokens/layout.css). Render once in each zone's layout.
 */
function ZoneMarker({ zone }: { zone: "web" | "client" | "admin" }) {
  useEffect(() => {
    const root = document.documentElement
    root.dataset.zone = zone
    return () => {
      if (root.dataset.zone === zone) delete root.dataset.zone
    }
  }, [zone])
  return null
}

export { ZoneMarker }
