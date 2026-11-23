# 05 · Accessibility findings (WCAG 2.1 AA)

Scope: the components proposed in `04` and the primitives they build on.

**How each claim was checked:**
- **Code:** static scan of `src/**/*.tsx` at commit `c418d69`, with file:line references.
- **Contrast:** computed from the OKLCH token values in `src/app/globals.css`. Conversion is OKLCH → sRGB with gamma encoding, then the WCAG relative-luminance formula. Alpha tokens (`/50`, `/10`) are blended over the stated surface in sRGB, the way browsers composite. Scripts are not part of the deliverable. Re-check any value with a contrast tool on the live page.
- **Rendered HTML:** `curl` against the running dev server (`localhost:3000`) for `/`, `/cenik`, `/rezervace`, `/login` and `/style-guide`. This confirmed: `lang="cs"`, exactly 1 `<h1>`, 1 `<main>`, 0 `aria-current`, and no `<img>` without `alt` on those pages.
- **Not done:** interactive browser testing (keyboard walk-through, screen reader, zoom/reflow). No browser-automation tool was available in this session. Findings marked *needs browser check* should be confirmed by hand.

Severity: **High** means a likely AA failure on a common path. **Medium** means an AA failure on a less common path, or a probable failure. **Low** means best practice or a latent issue.

## Summary

| # | Finding | WCAG | Severity | Confidence | Fix lands in |
|---|---|---|---|---|---|
| A1 | Focus ring contrast ≈ 1.6:1 everywhere | 1.4.11, 2.4.7 | High | High (computed) | Tokens (`--ring`), all primitives |
| A2 | 5 controls with no visible focus at all | 2.4.7 | High | High | `DisclosureButton`, `Card` link |
| A3 | Destructive text below 4.5:1 in light themes | 1.4.3 | High | High (computed) | Tokens (`--destructive`), `Alert`, `Button` |
| A4 | Selected state not exposed (slot pickers, payment choice, category picker) | 4.1.2 | High | High | `ToggleGroup`, `SlotPicker` |
| A5 | Errors and status messages not announced | 4.1.3 | Medium-high | High | `Alert` |
| A6 | 50 `<Label>`s not associated with their control | 1.3.1, 3.3.2, 4.1.2 | High | High | `Field` |
| A7 | Close buttons labelled in English ("Close") | 3.1.2 | Medium | High | `Dialog`, `Sheet` |
| A8 | Status colors (emerald/amber) below 4.5:1 as text | 1.4.3 | Medium | High (computed) | Tokens (`--success`, `--warning`) |
| A9 | Endless animations, no reduced-motion support | 2.2.2 | Medium | Medium | Tokens (motion), `Badge`, `Accordion` |
| A10 | Faded muted text below 4.5:1 | 1.4.3 | Medium | High | Lint rule |
| A11 | Input borders 1.43:1 against card | 1.4.11 | Medium | Medium | Tokens (`--input`) |
| A12 | Custom `role="radio"` groups without arrow-key support | 4.1.2 (ARIA pattern) | Medium | High | `ToggleGroup` |
| A13 | No `aria-current` in any of the 4 navigations | 1.3.1 (best practice) | Low-medium | High | `NavItem` |
| A14 | Charts are pointer-only | 2.1.1 | Low | Medium | `LineChart` |
| A15 | Dialog descriptions not linked via `aria-describedby` | 1.3.1 | Low | High | `AlertDialog`, `FormDialog` |
| A16 | Small touch targets in dense admin UI | 2.5.8 (2.2 only) | Low (info) | High | Density tokens |

---

## A1 · Focus indicator contrast is too low

**Where:**
- Global default: `* { @apply border-border outline-ring/50 }` (`src/app/globals.css:208`).
- Primitives: `focus-visible:ring-3 focus-visible:ring-ring/50` in `ui/button.tsx:7`, `ui/input.tsx:12`, `ui/select.tsx:44`, `ui/badge.tsx:8` (as `ring-[3px]`), `ui/accordion.tsx:43`, `site/faq.tsx:36`, `site/services-list.tsx:50`. `ring-ring/50` appears 23× in total.

**Computed contrast** of the ring at 50 % opacity against its surface:

| Theme | `--ring` | ring/50 vs card | ring at 100 % vs card |
|---|---|---:|---:|
| Light | `oklch(0.68 0.016 256)` | **1.61:1** | 2.88:1 |
| Client | `oklch(0.7 0.015 256)` | **1.56:1** | 2.67:1 |
| Dark | `oklch(0.56 0.019 256)` | **1.90:1** | 3.97:1 |

WCAG 2.1 asks for a focus indicator that is visible (2.4.7) with at least 3:1 against adjacent colors (1.4.11). Even at full opacity, the light ring fails.

**Fix:**
- `--ring: --gray-500` (0.556), used at **100 %**, gives 4.27:1 on background. Dark `--ring` 0.62 gives at least 4.6:1.
- Use a 2px ring with offset in the new `Button`, `Input`, `Select`, `ToggleGroup` and `Accordion`.
- See `tokens-proposal.css`.

## A2 · Controls with no visible focus

These elements have `outline-none` and no `focus-visible:` replacement, so keyboard focus is invisible:

| File:line | Element |
|---|---|
| `src/components/client/history-table.tsx:34` | "Zobrazit starší" toggle (raw `<button>`) |
| `src/components/client/form-score-overview.tsx:30` | `<Link>` card to `/client/mereni` |
| `src/app/admin/clients/[id]/page.tsx:580` | `CollapsibleTrigger` |
| `src/components/admin/training-plans-section.tsx:81` | `CollapsibleTrigger` |
| `src/components/client/meal-foods-table.tsx:315` | `CollapsibleTrigger` |

**Wider context:** 41 of the 42 raw `<button>`s outside `ui/` have no `focus-visible` classes. Those without `outline-none` still get the browser outline, colored `ring/50` by the global rule, so they fall under A1, not A2.

**Fix:** `DisclosureButton` (`04` G9), and `Card interactive` gets a focus ring for link cards (`04` G7).

## A3 · Destructive text contrast

| Pair | Light | Client | Dark |
|---|---:|---:|---:|
| `--destructive` on `--background` | **4.31** | **4.31** | 6.84 |
| `--destructive` on `--card` | 4.76 | 4.76 | 6.38 |
| `--destructive` on `bg-destructive/10` over card | **3.99** | **3.99** | 5.67 |

**Affected:**
- Every inline error: patterns P6/P7 (13 sites), `ErrorBanner` (`admin/error-banner.tsx:44`).
- `Button variant="destructive"` (text on `bg-destructive/10`, `ui/button.tsx:19`, 9 call sites).
- `Badge variant="destructive"`.
- Error text directly on the page background.

**Fix:** `--red-600: oklch(0.53 0.21 27)` gives 5.32:1 on background and 4.95:1 on its own tint (`tokens-proposal.css`).

## A4 · Selected state not exposed to assistive tech

These buttons show selection only through color. They have no `aria-pressed`, `aria-checked` or radio role:

- Time-slot buttons: `booking/booking-widget.tsx:157`, `client/booking-sheet.tsx:390`, `site/public-order-sheet.tsx:466`.
- Payment choice "Celou částku / Záloha": `client/booking-sheet.tsx:429-442`.
- Client category picker: `admin/client-category-fields.tsx:105-117`. The disabled reason is only in `title`, which is not reliably announced.

A screen-reader user picking a booking slot cannot tell which slot is selected. This is the primary conversion path.

**Fix:** `ToggleGroup type="single"` (radio semantics) inside `SlotPicker` (`04` G3, G4).

## A5 · Errors and status messages are not announced

- `src` contains 0 `role="alert"` and 0 `role="status"`. The only `aria-live` is the cookie bar (`site/cookie-consent.tsx:43`).
- Inline errors after a submit (P6/P7, `ErrorBanner`) appear silently.
- Toasts use Base UI `Toast`, whose viewport provides a live region (Base UI docs). Toast success messages are therefore probably announced. **Needs browser check.**

**Fix:** `Alert` with `role="alert"` (destructive) or `role="status"` (`04` G5). Move focus to the first invalid field on submit where a form re-renders with errors.

## A6 · Labels not associated with controls

There are 50 `<Label>` elements without `htmlFor` in 17 files, and their control is not nested inside them. Heaviest:
- `admin/add-event-dialog.tsx` (9: lines 124-200)
- `admin/event-details-dialog.tsx` (5: lines 90-124)
- `admin/meeting-details-dialog.tsx` (5: lines 197-228)
- `client/booking-sheet.tsx` (4: lines 309, 346, 369, 422)
- `admin/lecture-form-fields.tsx` (4)
- `admin/macro-calculator.tsx` (3)
- `admin/training-plan-days-editor.tsx` (3)

Clicking these labels does not focus the field, and the field has no accessible name unless the control sets its own. Some wrap multi-part controls (date + time selects, button groups); those need `<fieldset>` + `<legend>` or `role="group"` + `aria-labelledby`.

**Fix:** `Field` / `Fieldset` (`04` G1) generate and wire the ids.

## A7 · English accessible names in a Czech UI

The close button in all three overlay primitives is named "Close":
- `ui/dialog.tsx:80`
- `ui/drawer.tsx:101`
- `ui/sheet.tsx:88`

The `DialogFooter showCloseButton` text is also "Close" (`ui/dialog.tsx`, `ui/drawer.tsx`; not used by call sites today). The page is `lang="cs"`, so a Czech voice reads an English word.

Other Czech labels are correct, for example `aria-label="Zavřít"` in `ui/toast.tsx:75` and `admin/error-banner.tsx:49`.

**Fix:** "Zavřít" in the primitives, plus an i18n constant for library strings.

## A8 · Status colors as text

| Use | Color | On white | Where |
|---|---|---:|---|
| "done" text | `text-emerald-600` | **3.77** | `admin/training-workspace.tsx:53`, `inbody-detail-dialog.tsx:61`, `client/training-schedule-sections.tsx:130` |
| "warn" text | `text-amber-600` | **3.19** | `admin/training-workspace.tsx:52` |
| Check icon | `text-emerald-600` | 3.77 (non-text, passes 3:1) | `admin/training-log-editor.tsx:330` |

Values are computed from Tailwind's sRGB hex equivalents. The OKLCH palette in Tailwind v4 differs by under 1 %.

**Fix:** `--success` (`oklch(0.5 0.12 155)`, 5.11:1) and `--warning` (`oklch(0.52 0.13 60)`, 5.17:1).

## A9 · Motion

- `animate-ping` runs endlessly on the availability dot (`site/availability-badge.tsx:23`).
- The `service-nudge` pulse runs endlessly on services accordion markers (`globals.css:221-237`, used at `site/services-list.tsx:73`).
- Both start automatically, last longer than 5 s and sit next to other content, with no pause control. That is a likely 2.2.2 failure.
- There is no `prefers-reduced-motion` handling anywhere in `src`: 0 hits for `motion-reduce`, `motion-safe` and `prefers-reduced-motion`.

**Fix:**
- `motion-safe:` on both animations.
- Duration tokens collapse to 0 under `prefers-reduced-motion` (`tokens-proposal.css` § Scales).
- Cap the nudge to a few iterations.

## A10 · Faded muted text

`text-muted-foreground/70` is used for real text at `inbody-radar-chart.tsx:329` (xs italic). It measures 3.54:1 light and 3.12:1 client. Other faded uses are icons:
- `/60` in `ui/tile.tsx:53` (arrow; decorative).
- `/50` in `app/admin/page.tsx:394` (chevron).
- `/30` for placeholder icons (`lecture-card.tsx:50`, `app/(marketing)/prednasky/[id]/page.tsx:119`).

These are acceptable as decoration.

For reference, plain `--muted-foreground` passes everywhere:

| Theme | On background | On card | On muted |
|---|---:|---:|---:|
| Light | 6.72 | 7.43 | 6.05 |
| Client | 5.42 | 5.99 | 4.88 |
| Dark | 6.88 | 6.41 | 5.40 |

**Fix:** lint against `text-muted-foreground/` with opacity below 100 on text elements.

## A11 · Input boundary contrast

`--input` / `--border` against card measures 1.43:1 (light) and 1.41:1 (client). Inputs are `bg-transparent` with a 1px border (`ui/input.tsx:12`, `ui/select.tsx:44`), so the border is the only visual cue for where the field is.

WCAG 1.4.11 asks for 3:1 on visual information needed to identify a component. This is shadcn's default look and is widely debated. **Confidence: medium.** Whether a label above the field is enough is an interpretation call.

**Fix option:** `--input: --gray-400` (`oklch(0.69 0.016 256)`), which gives about 3.1:1. That is a visible design change (06, Q4).

## A12 · Hand-built radio groups

`measurement-form-fields.tsx:60,138-141` and `client/slot-reminder-card.tsx:114-122` declare `role="radiogroup"` / `role="radio"` + `aria-checked`. They have no roving tabindex and no arrow-key handling (0 `onKeyDown`/`Arrow` matches in both files). Each option is a separate tab stop, which contradicts the radio pattern that screen-reader users expect.

**Fix:** `ToggleGroup` / `RadioGroup` on Base UI (`04` G3).

## A13 · Current page in navigation

- `client/bottom-nav.tsx`, `client/desktop-nav.tsx`, `site/site-header.tsx` and `admin/admin-sidebar.tsx` mark the active item visually only.
- The active icon/text change happens at `client/bottom-nav.tsx:59-62` and `site/site-header.tsx:85`.
- shadcn `SidebarMenuButton isActive` sets a `data-active` attribute only (`ui/sidebar.tsx:501-526`).
- Rendered `/`, `/cenik` and `/rezervace` contain 0 `aria-current`.

**Fix:** a shared `NavItem` sets `aria-current="page"` (`04` G15).

## A14 · Charts

The four line charts expose data through `role="img"` + `aria-label` listing every value, for example `measurement-chart.tsx:151-152`. That satisfies 1.1.1. The hover crosshair (per-point value) is pointer/touch only, with no keyboard equivalent. Because the same data is in the label, and on admin pages in an adjacent table, this is low severity.

**Fix:** `LineChart` can make the plot focusable and move the crosshair with ← / → (`04` G8).

## A15 · Dialog descriptions

`ConfirmDialog` (`ui/confirm-dialog.tsx:55-57`) and `FormDialog` (`admin/form-dialog.tsx:114-116`) render the description as a plain `<p>`, not `DialogDescription`, so it is not linked via `aria-describedby`. Only `admin/delete-client-dialog.tsx:49` uses `DialogDescription`.

**Fix:** `AlertDialog` / `FormDialog` use the description slot.

## A16 · Target size (informational)

WCAG 2.1 AA has no target-size requirement. 2.5.5 is AAA. WCAG 2.2 AA adds 2.5.8 (minimum 24×24 px). Sizes today:
- Admin uses `Button size="sm"` (h-7, 28px) 56× and `icon-sm` (28px) 7×. Both pass 24px.
- `size="xs"` / `icon-xs` (24px) is used 2×. It passes exactly.
- Combobox chip remove (`ui/combobox.tsx:252`, `icon-xs`) also has **no accessible name**. It is latent, because chips are not used in the app.

No action needed for 2.1. Keep the density tokens at 24px or more if 2.2 is a target.

---

## Checked and OK

- `<html lang="cs">` is set (`src/app/layout.tsx:32`, confirmed in rendered HTML).
- Exactly one `<h1>` on each checked page. A `<main>` landmark exists in every layout: `app/(marketing)/layout.tsx`, `app/client/layout.tsx`, `app/admin/layout.tsx` and the auth pages.
- There is no skip link, but `<main>` and `<nav>` landmarks exist. That is a sufficient technique for 2.4.1 (ARIA11). A skip link is still recommended for the long site header.
- Icon-only buttons outside `ui/` have names, via `aria-label` or `sr-only` text. Checked: `admin/cancel-payment-dialog.tsx:36`, `inbody-radar-chart.tsx:512,518`, `inbody-score-card.tsx:190,209`, `admin/training-plan-days-editor.tsx:130` (`DeleteIconButton` `sr-only` label).
- Images: every `<Image>` has `alt`. Two have `alt=""` (decorative): `app/login/page.tsx:73` and `admin/lecture-form-fields.tsx:110`. The login background is decorative, so that is correct. The lecture form preview should be confirmed decorative.
- Charts use `role="img"` + descriptive `aria-label`.
- `aria-pressed` is used correctly on `CategoryFilter`, `MassageBooking`, the training view switch and copy-source cards. The visual style varies, but the semantics are right.
- Base UI primitives (Dialog, Select, Combobox, Accordion, Tabs) provide focus trapping, keyboard support and ARIA wiring.
