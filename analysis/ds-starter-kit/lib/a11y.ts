// Shared accessibility prop types. Components whose content can't name them (icon-only buttons,
// form controls, progress bars, ...) require one of these so a missing name is a compile error
// instead of a screen-reader dead end (WCAG 4.1.2 Name, Role, Value).
export type AccessibleName =
  | { "aria-label": string; "aria-labelledby"?: string }
  | { "aria-labelledby": string; "aria-label"?: string };

/** Same, but a form control may instead be named by a `<Label htmlFor={id}>`. */
export type ControlName =
  AccessibleName | { id: string; "aria-label"?: string; "aria-labelledby"?: string };
