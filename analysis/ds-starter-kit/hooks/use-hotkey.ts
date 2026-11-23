import { useEffect, useRef } from "react";

/**
 * Global keyboard shortcut (Guidelines → Accessibility).
 *
 *   useHotkey("mod+k", openSearch);   // ⌘K on macOS, Ctrl+K elsewhere
 *   useHotkey("/", focusSearch);
 *   useHotkey("escape", close);
 *
 * Single-key shortcuts don't fire while the user types in an input, textarea, select or
 * contenteditable — modifier combos (mod/ctrl/alt) do.
 */
export function useHotkey(
  combo: string,
  handler: (event: KeyboardEvent) => void,
  { enabled = true }: { enabled?: boolean } = {},
) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!enabled) return;
    const parts = combo.toLowerCase().split("+");
    const key = parts.pop()!;
    const mod = parts.includes("mod");
    const ctrl = parts.includes("ctrl");
    const alt = parts.includes("alt");
    const shift = parts.includes("shift");
    const isMac = typeof navigator !== "undefined" && /mac/i.test(navigator.platform);
    // Symbols like "?" already include Shift in `e.key`; Alt+K on macOS types "˚", so Alt combos match the key's `code`.
    const symbol = key.length === 1 && !/[a-z0-9]/.test(key);
    const code = /^\d$/.test(key) ? `Digit${key}` : `Key${key.toUpperCase()}`;

    const onKeyDown = (e: KeyboardEvent) => {
      const wantMeta = mod && isMac;
      const wantCtrl = ctrl || (mod && !isMac);
      if (e.key.toLowerCase() !== key && !(alt && e.code === code)) return;
      if (
        e.metaKey !== wantMeta ||
        e.ctrlKey !== wantCtrl ||
        e.altKey !== alt ||
        (e.shiftKey !== shift && !symbol)
      )
        return;
      const target = e.target as HTMLElement | null;
      const typing =
        !!target &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if (typing && !(mod || ctrl || alt)) return;
      e.preventDefault();
      handlerRef.current(e);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [combo, enabled]);
}
