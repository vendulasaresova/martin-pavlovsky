# 04 · Duplicates and unification (main document)

Each group below lists:
- its **members**, with file paths and usage counts (importing files, from `component-inventory.json`, or exact-string occurrences for JSX patterns, from `02` § Repeated patterns);
- **what they share and how they differ**;
- **similarity** and **confidence**;
- a **unified component proposal**;
- a **mapping** to shadcn/ui or Base UI (the reference used in place of tricentis-ui, see `01`);
- the **impact and risks**.

Levels follow atomic design: **atom** (single element), **molecule** (a few atoms with one job), **organism** (feature-level composition).

Groups are ordered by **impact × confidence**, highest first. The migration order is in `06`.

| # | Group | Members | Similarity | Call sites to touch | Proposed |
|---|---|---:|---|---:|---|
| G1 | Form field wrapper | 112 wrappers / 30 files | High | ~112 | `Field` (molecule) |
| G2 | Overlays: Dialog / Drawer / Sheet | 3 primitives + 3 patterns | High | ~30 files | `Dialog` + responsive `Sheet` |
| G3 | Choice controls (toggle chips, segmented, choice cards) | 9 implementations | Medium-high | 9 files | `ToggleGroup` (molecule) |
| G4 | Time-slot picker | 3 implementations | High | 3 files | `SlotPicker` (organism) |
| G5 | Inline alerts and error banner | 3 + toast | High | 14 files | `Alert` (molecule) |
| G6 | Headings and page chrome | 5 patterns + Eyebrow + PageHero | Medium | ~45 files | `PageHeader`, `SectionHeader`, type roles |
| G7 | Cards | Card × 5 ad-hoc shapes, Tile, ChartCard | Medium | ~25 call sites | `Card variant` |
| G8 | Line charts | 4 charts + legend + crosshair | High | 4 files | `LineChart` (organism) |
| G9 | Data tables + "show more" | 4 tables + 3 toggles | High | 8 files | `DataTable` + `DisclosureButton` |
| G10 | Badges | Badge + 2 overrides + 2 wrappers | Medium | ~6 call sites | `Badge` variants |
| G11 | Icon chip | 18 occurrences, 3 sizes | High | 15 files | `IconChip` (atom) |
| G12 | Buttons | Button, SiteButton, SaveButton | Medium | 12 files | `Button` + `LinkButton` + `SubmitButton` |
| G13 | Empty states | dashed card + 14 "Zatím…" lines | Medium | ~20 | `EmptyState` (molecule) |
| G14 | Accordions / disclosure | ui/accordion, FAQ, ServicesList, 4 collapsible triggers | Medium | 7 files | `Accordion variant` |
| G15 | Navigation | 4 navs | Low | n/a | Keep separate; share `NavItem` model |

---

## G1 · Form field wrapper → `Field`

**Members**

- **112 hand-written wrappers** of the form `<div className="flex flex-col gap-1.5"><Label …/>…control…</div>` in **30 files**. Class variants: `flex flex-col gap-1.5` 86×, `flex flex-1 flex-col gap-1.5` 13×, `gap-1` 9×, others 4×. Source: multiline scan for `<div className="…">\s*<Label`.
- `FormSelect` (`admin/form-select.tsx`, 13 importers), `DatePickerField` (`date-picker-field.tsx`, 8), `TimePickerField` (`admin/time-picker-field.tsx`, 5), `MinSecField` (`admin/min-sec-field.tsx`, 2), `RpeSelectField` (`admin/rpe-select-field.tsx`, 1), `AutoSubmitTextField` (`admin/auto-submit-text-field.tsx`, 2). These are the *controls* that go inside the wrapper.

**Same:** label on top, control below, 6px gap.

**Different:**
- Gap is 4 vs 6px.
- `flex-1` appears when fields sit in a row.
- Label size is sometimes `text-xs` (`admin/nutrition-plan-editor.tsx:184`, `admin/add-event-dialog.tsx:183`).
- **50 of the labels have no `htmlFor`.** That is not a style difference but an accessibility defect (see `05` A6).
- There is **no shared slot** for help text or an error message. Errors are rendered ad hoc, or by redirecting to `?error=` and `ErrorBanner`.

**Similarity:** high. **Confidence:** high.

**Proposal:** `Field` (molecule).
```tsx
<Field label="Datum" description?="…" error?="…" orientation?="vertical|horizontal" size?="default|sm">
  <DatePickerField name="date" />     {/* Field injects id + aria-describedby via context */}
</Field>
```
- Generates the `id` (`useId`) and passes it to the control through context. This fixes the 50 orphan labels by construction.
- What disappears: the free choice of gap and label size, and every orphan `<Label>`.

**Mapping:** shadcn/ui **`Field`** (`field.tsx`, the current shadcn registry; not installed here). Use it as the base and **extend** it so it auto-wires Base UI controls (Select/Combobox triggers need `id` on the trigger, see `admin/form-select.tsx:27-28`). Base UI also ships `Field` and `Fieldset` primitives.

**Impact:** about 112 wrappers in 30 files. Mechanical, low risk.

**Risks:**
- Controls built from several inputs (`TimePickerField`: two Selects into a hidden input; `MinSecField`: two inputs) need a `Fieldset` with a `legend`, not a single `label`.
- Dense admin rows rely on `flex-1`. Keep `className` passthrough.

---

## G2 · Overlays: Dialog / Drawer / Sheet

**Members**

| Member | File | Importers | Placement | Width | Padding | Header/footer slots | Close label |
|---|---|---:|---|---|---|---|---|
| `Dialog` | `ui/dialog.tsx` | 7 | Centered | `sm:max-w-sm` | `p-4` | `DialogHeader`, `DialogFooter` (`-mx-4 -mb-4 … bg-muted/50`) | "Close" (EN) `:80` |
| `Drawer` (exports `Dialog*` names) | `ui/drawer.tsx` | 14 (all admin + `site/how-it-works-drawer`) | Right ≥768px, bottom <768px, **auto** (`:60-61`) | `max-w-xl` | `p-4` | Same as Dialog (copied) | "Close" (EN) `:101` |
| `Sheet` | `ui/sheet.tsx` | 10 (client + site) | `side` prop (manual) | `w-3/4 sm:max-w-xl` | none (`p-0` at call sites) | `SheetHeader`, `SheetFooter` exist but are **used 0×** | "Close" (EN) `:88` |
| Pattern P3: responsive side | 8 client/site files | 9× | `useMediaQuery("(min-width: 768px)")` + `side={isDesktop ? "right" : "bottom"}` | | | | |
| Pattern P1: sheet header | 8 files | 10× | | | `py-4 pr-12 pl-6 border-b` | | |
| Pattern P2: sheet body | 5 files | 7× | | | `px-6 py-6 overflow-y-auto` | | |

Pattern examples: `client/booking-sheet.tsx:64,220,227,234`, `client/payment-sheet.tsx:37,47,50,57`, `client/notification-center.tsx:94,147,150,198`, `site/public-order-sheet.tsx:158,296,301,307`.

**Same:**
- All three wrap Base UI `Dialog` (`@base-ui/react/dialog`).
- Overlay is identical: `bg-black/10 backdrop-blur-xs`, `duration-150` (`ui/dialog.tsx:34`, `ui/sheet.tsx:29`, `ui/drawer.tsx:39`).
- Close-button markup is identical.
- Drawer and Sheet share placement and animation: `slide-in-from-right/bottom`, `max-h-[85svh] rounded-t-2xl` on mobile.

**Different:**
- **Drawer** is "Sheet with the Dialog API and automatic side". It exists so admin screens could switch modal → panel "with a one-line import change" (`ui/drawer.tsx:11-19`).
- **Sheet** call sites rebuild the automatic side (P3) and the header and body layout (P1/P2) by hand. Header padding: Drawer `p-4`, Sheet call sites `pl-6 pr-12 py-4`.
- Title size: Dialog `text-base leading-none`, Sheet `text-base`.

**Similarity:** Drawer ↔ Sheet **high**, behaviour nearly identical. Dialog ↔ Sheet **medium**: different placement, same job. **Confidence:** high.

**Proposal**

1. **`Dialog`** (organism shell, centered). Keep it for short confirmations and focused tasks. Fix the close label (`aria-label="Zavřít"`).
2. **`Sheet`** (organism shell) with `side="right" | "bottom" | "left" | "top" | "responsive"`. Make **`responsive` the default**: right on md+, bottom below, using one `useIsDesktop()` hook.
3. Make the slots match the real usage:
   - `SheetHeader` adopts P1 (`px-(--sheet-padding-x) py-4 pr-12 border-b`).
   - Add `SheetBody` (P2).
   - `SheetFooter` stays sticky at the bottom.
4. **`ui/drawer.tsx` disappears.** Its 14 importers switch to `Sheet` and rename `Dialog*` to `Sheet*`, or a temporary re-export shim keeps the `Dialog*` names.
5. **`AlertDialog`** (molecule). Replaces `ConfirmDialog` (`ui/confirm-dialog.tsx`, 8 importers) and the hand-built `admin/delete-client-dialog.tsx`. It uses `role="alertdialog"` semantics. Keep the `ConfirmDialog` convenience API on top of it.
6. **`FormDialog`** (`admin/form-dialog.tsx`, 8 importers) stays as an organism pattern, re-based on `Sheet`.
   - **Disappears:** P1, P2 and P3 at all 8 client/site files, the duplicated `DialogHeader`/`DialogFooter` code in `drawer.tsx`, and the English "Close" ×3.

**Mapping:**
- shadcn **Dialog**: use unchanged.
- shadcn **Sheet**: extend with `side="responsive"` and `SheetBody`.
- shadcn **AlertDialog**: new to this app; Base UI `alert-dialog` exists in `node_modules/@base-ui/react`.
- Don't name anything `Drawer`: shadcn's `Drawer` is a different (vaul) component.

**Impact:** 14 Drawer importers (import rename), 10 Sheet importers (8 lose P1–P3), 8 ConfirmDialog importers (API kept). About 30 files.

**Risks:**
- Drawer content is written with `DialogFooter`'s negative margins (`-mx-4 -mb-4`) against `p-4`. Moving it to Sheet's `px-6` changes footer bleed. Check every admin drawer visually.
- `SheetContent keepMounted` (`ui/sheet.tsx:52-57`) is used by the intake wizard to keep in-progress state. Keep it.
- `public-order-sheet` uses container queries (`@md:`) inside the sheet. A width change shifts its breakpoint.

---

## G3 · Choice controls (toggle chip, segmented control, choice card)

**Members**: all hand-rolled `<button>`s.

| Member | File:line | Role / ARIA | Shape | "Selected" style | Uses |
|---|---|---|---|---|---:|
| Category filter chips | `category-filter.tsx:55` | `aria-pressed`, multi | pill `rounded-full border px-3 py-1.5` | `bg-slate-700 text-white` | 3 files |
| Massage length chips | `booking/massage-booking.tsx:30` | `aria-pressed` + `role="group"` | pill `px-4 py-1.5` | `bg-inverse-foreground text-inverse` | 1 |
| Training view switch | `admin/training-workspace.tsx:150` | `aria-pressed` | segmented pill | `bg-background shadow-sm` | 1 |
| Client training tabs | `app/client/trenink/page.tsx:69-72` | link + `aria-current` | segmented pill | `bg-background shadow-sm` | 1 |
| Payment choice | `client/booking-sheet.tsx:429-442` | **none** | segmented pill in `ring-1` track | `bg-primary text-primary-foreground` | 1 |
| Copy-source cards | `admin/training-content-section.tsx:42` | `aria-pressed` | `rounded-xl border` card | `border-foreground bg-muted` | 1 |
| Measurement type cards | `measurement-form-fields.tsx:138` | `role="radio"` in `radiogroup`, **no arrow keys** | card | own style | 2 |
| Slot reminder options | `client/slot-reminder-card.tsx:114-122` | `role="radio"` in `radiogroup`, **no arrow keys** | chip | own style | 1 |
| Client category picker | `admin/client-category-fields.tsx:105` | **none** | icon card `rounded-lg border` | `border-primary bg-primary/10 text-primary` | 1 |
| Badge `slate` variant | `ui/badge.tsx:23-24` | (style only) | | `bg-slate-700` | used by chips |
| `ui/radio-group`, `ui/tabs` | `ui/radio-group.tsx`, `ui/tabs.tsx` | Base UI, correct ARIA | | | 1 and 2 (one is style-guide) |

**Same:** "pick one or several from a small fixed set", button-shaped, selection shown by fill.

**Different:**
- **5 different selected styles**: slate-700, inverse, primary, background+shadow, border-foreground. There is no `--selected` token (see `03` §1.3).
- 3 ARIA models (`aria-pressed`, `role=radio`, none). The `role="radio"` versions don't implement roving tabindex or arrow keys (grep `onKeyDown|Arrow` in both files: 0 hits).
- 3 shapes: chip, segmented, card.

**Similarity:** medium-high. One behaviour family, three shapes. **Confidence:** high.

**Proposal:** `ToggleGroup` (molecule) built on Base UI `toggle-group` / `radio-group`.
```tsx
<ToggleGroup type="single|multiple" variant="chip|segmented|card" size="sm|md" value onValueChange aria-label>
  <ToggleGroupItem value="trenink" icon={Dumbbell}>Trénink</ToggleGroupItem>
</ToggleGroup>
```
- `type="single"` uses radio semantics with arrow keys. `multiple` uses `aria-pressed`.
- Selected state comes from **one** token pair, `--selected` / `--selected-foreground`. An `on-inverse` modifier covers the dark band in `massage-booking`.
- Segmented navigation (`/client/trenink` tabs) stays links with `aria-current`, rendered with the same `variant="segmented"` look (`asChild`/`render`).
- **Disappears:** Badge `slate`, the 5 ad-hoc selected styles, hand-written `role="radio"`.

**Mapping:** shadcn **ToggleGroup** (new) and shadcn **RadioGroup** (`variant="card"` extends it). Use Base UI `toggle-group` and `radio-group`, both present in `node_modules/@base-ui/react`.

**Impact:** 9 files, about 10 call sites.

**Risks:**
- `CategoryFilter` is **multi-select**, and filtering logic depends on "all on by default" (`category-filter.tsx:1-4` comment). Keep `type="multiple"`.
- Copy-source cards contain rich content (title + meta). The `card` variant must accept children.
- Designer decision needed on the single selected color (06, Q2).

---

## G4 · Time-slot picker → `SlotPicker`

**Members**

| Member | File | Uses | Calendar | Slot button | Grouping |
|---|---|---:|---|---|---|
| Public booking | `booking/booking-widget.tsx:116,157` | 2 (`/rezervace`, `MassageBooking`) | `ui/calendar` | `rounded-full border px-2 py-1.5 text-sm`, selected `bg-primary` | server `groupSlotsByDay` (`lib/booking-slots.ts`) |
| Client booking | `client/booking-sheet.tsx:347,390` | 3 | `ui/calendar` | **identical classes** | `groupSlotsByDay` |
| Public order | `site/public-order-sheet.tsx:424,466` | 4 | `ui/calendar` | identical + `h-9 @md:w-28` (column layout) | **own `groupByDay()` copy** (`:85-100`, comment admits it mirrors the lib) |

**Same:** calendar with available days enabled, then a grid of time pills for the chosen day, then one selected slot. Same selected style, same empty state (none).

**Different:**
- Public order uses a container-query column layout.
- `booking-widget` fires analytics (`track("booking_slot_select")`, `:161`).
- None of the three exposes the selected state to assistive tech (no `aria-pressed` or radio role, see `05` A4).

**Similarity:** high. **Confidence:** high.

**Proposal:** `SlotPicker` (organism).
```tsx
<SlotPicker days={DaySlots[]} value onValueChange layout="grid|columns" onSlotSelect?={analyticsHook} />
```
- Internally: `Calendar` + `ToggleGroup type="single" variant="chip"` (G3).
- **Disappears:** 3 copies of the slot grid and `groupByDay` in `public-order-sheet.tsx`.

**Mapping:** new composition. shadcn has no slot picker. The shadcn Calendar "time picker" blocks are the closest reference.

**Impact:** 3 files.

**Risks:**
- `booking-widget` reserves "at least 2 rows" of placeholder cells to prevent layout jump (`:34-37`). Keep that behaviour.
- Analytics must still fire.

---

## G5 · Inline alerts and error banner → `Alert`

**Members**

| Member | Shape | Count | Examples |
|---|---|---:|---|
| P6 small alert | `rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive` | 8 | `client/booking-sheet.tsx:470`, `booking/booking-widget.tsx:209`, `site/public-order-sheet.tsx:499`, `client/intake-wizard.tsx:1187` |
| P7 large alert | `rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive` | 5 | `app/login/page.tsx:127`, `app/client/profil/page.tsx:45`, `app/zalozit-pristup/page.tsx:49` |
| `ErrorBanner` | P6 shape + dismiss button + reads `?error=` | 7 importers | `admin/error-banner.tsx:44` |
| `toast` | Floating, success/error | 9 importers | `ui/toast.tsx` |

**Same:** destructive tint, destructive text, small type.

**Different:**
- Radius and padding (lg/3-2 vs xl/4-3).
- Only `ErrorBanner` is dismissible.
- **None has `role="alert"` or `aria-live`.** In all of `src` there are 0 `role="alert"`/`role="status"` and a single `aria-live` (cookie bar, `site/cookie-consent.tsx:43`). Errors that appear after a submit are not announced (`05` A5).
- No success/info variant exists. Success uses toast only.

**Similarity:** high. **Confidence:** high.

**Proposal:** `Alert` (molecule): `variant="destructive|success|warning|info"`, `size="sm|md"`, optional `onDismiss`, `role="alert"` for destructive and `role="status"` otherwise. `ErrorBanner` becomes a thin wrapper (URL logic only). Disappears: P6 and P7.

**Mapping:** shadcn **Alert**. Extend it with `success`/`warning` (needs the new tokens, `03` §1.3) and `size`.

**Impact:** 13 inline sites + `ErrorBanner`.

**Risk:**
- With `role="alert"` on server-rendered errors present at page load, screen readers may announce them immediately. This is usually desired, but confirm.
- The destructive token change (`03`) slightly darkens every alert.

---

## G6 · Headings and page chrome → `PageHeader`, `SectionHeader`, type roles

**Members:**
- P5 back link (10×).
- P9 admin page container (10×).
- P10 admin h1 (22×).
- P11 client h1 (5×).
- P12 section heading (35×, 3 spellings).
- `Eyebrow` (`ui/eyebrow.tsx`, 23 importers).
- `PageHero` and `Section` (`site/page-section.tsx:18,56`, 13 importers).

| Role | Admin | Client | Site |
|---|---|---|---|
| h1 | `text-2xl font-medium` | `text-2xl sm:text-3xl font-semibold` (+ 3 other variants) | `PageHero`: `text-4xl sm:text-5xl font-medium` |
| h2 | `text-lg font-medium` / `font-semibold` | `text-lg font-semibold` | `Section`: `text-3xl font-medium` |
| back link | P5 | P5 | none |

Full tally: `03` §2.

**Same:** `tracking-tight` everywhere, Eyebrow above titles, same back-link look.

**Different:**
- **Weight changes by zone and even within the admin zone** (h2 `medium` 8× vs `semibold` 4×).
- The client zone uses 4 different h1 sizes.

**Similarity:** medium. Same role, inconsistent values. Unifying this is partly a **design decision** (06, Q3). **Confidence:** high on the inventory, medium on the target values.

**Proposal**

- Type role utilities: `title`, `heading`, `subheading`, `display`, `eyebrow` (`tokens-proposal.css` § Typography).
- **`PageHeader`** (molecule): `{ back?: {href,label}, eyebrow?, title, description?, actions? }`. Covers P5 + P10/P11 + an actions row (`flex flex-wrap items-center justify-between gap-3`, 15× in `02` scan).
- **`SectionHeader`** (molecule): `{ title, action? }`. Covers P12 + the "title + ghost link on the right" rows (`flex items-center justify-between gap-4`, 13×).
- **`PageContainer`** (layout atom): `size="admin|client|site"`. Covers P9.
- `PageHero` and `Section` stay as the site-specific variants of the above.

**Mapping:** no direct shadcn component. shadcn **blocks** use the same pattern. New components.

**Impact:** about 45 files (mostly `app/**/page.tsx`).

**Risk:** visual change in whichever zone loses its weight. Low technical risk.

---

## G7 · Cards → `Card` variants

**Members:** `ui/card.tsx` (47 importers) and the shapes call sites build on it.

| Shape | How it's built today | Count | Examples |
|---|---|---:|---|
| Outline (default) | `<Card>` → `rounded-xl ring-1 ring-foreground/10` | 5 plain + many with className | admin pages |
| Elevated | `<Card elevated>` → `rounded-2xl ring-0` | 70 | admin cards, `lecture-card.tsx:33` |
| Interactive | `<Card interactive>` → elevated + shadow + hover lift | 12 | `ui/tile.tsx:31`, `admin/nutrition-plan-card.tsx:48` |
| **Manual "elevated"** | `<Card className="rounded-2xl">` (ring hidden by `.client-theme [data-slot=card]`, `globals.css:202`) | 10 | `client/event-row.tsx:80`, `client/slot-reminder-card.tsx:76` |
| Dashed (nudge/empty) | `className="rounded-2xl border-dashed"` | 8 | `client/empty-schedule-card.tsx:100`, `client/next-available-slot-card.tsx:59` |
| Inverse/hero | `className="rounded-3xl border-0 bg-primary text-primary-foreground"` | 2–3 | `client/intake-prompt-card.tsx:28` |
| `Tile` | Card + icon/title/arrow header, `size` default/lg | 2 importers | `ui/tile.tsx` |
| `ChartCard` | Card elevated + small h3 | 2 importers | `chart-card.tsx` |

**Same:** one primitive, one padding system (`--card-spacing`).

**Different:**
- **Radius depends on the code path:** xl (outline) vs 2xl (elevated) vs 3xl (hero).
- The client zone gets "elevated" via two mechanisms: the prop, and `rounded-2xl` plus a CSS override that kills the ring.
- `border-dashed` on a ring-based card only shows if a border exists. It works today because `.client-theme` sets `--border`, but the ring is suppressed by CSS. Fragile. **Confidence: medium.** To verify, render a dashed card outside `.client-theme`.

**Similarity:** medium. **Confidence:** high.

**Proposal:** `Card` with `variant="outline|elevated|dashed|inverse"`, `interactive?: boolean`, `size="sm|md|lg"` (lg = `--card-spacing: 8`, used at `inbody-score-card.tsx:155,192`).
- Keep the `CardHeader`/`CardTitle`/`CardAction` slots.
- `Tile` and `ChartCard` become documented compositions (molecules) on top.
- **Disappears:** the `.client-theme [data-slot=card]` override, ad-hoc `rounded-2xl`/`rounded-3xl`, and the `elevated` boolean (folded into `variant`).

**Mapping:** shadcn **Card**. Extend with `variant` (shadcn has only `size`).

**Impact:** about 25 call sites plus 70 `elevated` props (codemod `elevated` → `variant="elevated"`).

**Risk:** the client zone today relies on CSS to hide rings for *all* cards. Making that explicit per call site could miss one. Mitigation: set the default `variant` per zone via context or `data-` attribute.

---

## G8 · Line charts → `LineChart`

**Members**

| Member | File | Uses | Series | Legend | Crosshair | Extra |
|---|---|---:|---|---|---|---|
| `WeightProgressChart` | `measurement-chart.tsx` | 2 | weight + dashed target | P14 | yes | `minimal` mode (`:153`) |
| `SingleMetricTrendChart` | `single-metric-trend-chart.tsx` | 4 | 1 | none | yes | |
| `ProgressLineChart` | `client/progress-line-chart.tsx` | 1 | cumulative + dashed plan | P14 | yes | |
| `InbodyCompositionChart` | `inbody-composition-chart.tsx` | 2 | 2 series × (solid, dashed) | P14 ×2 | yes | |

Shared plumbing: `chart-crosshair.tsx` (4 importers), `hooks/use-chart-hover.ts`, `chart-card.tsx`.

**Same:**
- Each file declares `WIDTH`/`HEIGHT`.
- Each uses `scalePoint` + `scaleLinear` + `LinePath curveMonotoneX`.
- Each has `preserveAspectRatio="none"`, `role="img"` + `aria-label` listing values, the same mouse+touch handlers (`:153-156` / `:119-122` / `:100-103` / `:102-105`), and the same date row under the chart with `ChartCrosshairDate`.
- `formatShortDate` is duplicated in all 4 (plus `inbody-radar-chart.tsx:43`).
- Colors come only from `var(--foreground)` / `var(--muted-foreground)` / `var(--border)`.

**Different:** number of series, dashed target line, value formatter, `minimal` flag.

**Similarity:** high. **Confidence:** high.

**Proposal:** `LineChart` (organism).
```tsx
<LineChart data series={[{key, label, style:"solid|dashed", format}]} height xLabel={formatShortDate} minimal? legend? ariaLabel />
```
- Internally uses `useChartHover`, `ChartCrosshair`, `ChartLegend` (P14 as a molecule).
- **Disappears:** 4 copies of scales, handlers and legend markup, plus 5 copies of `formatShortDate`. Move it to `lib/date.ts`.

**Mapping:** shadcn **Chart** is Recharts-based, so it is **not** a drop-in. Keep visx. Adopt shadcn Chart's `ChartConfig` / `ChartLegend` *API shape* so a later switch is cheap. **New component.**

**Impact:** 4 files, about 10 consumer call sites unchanged if the wrappers keep their names.

**Risk:**
- `InbodyCompositionChart` hover drives the parent dialog via `onHoveredIndexChange` (`use-chart-hover.ts:8-9`). Expose it as a prop.
- Charts are hover/touch-only, with no keyboard access. Address it in the new component (`05` A8).

---

## G9 · Data tables + "show more" → `DataTable` + `DisclosureButton`

**Members**

| Member | File | Uses | Collapsed-row technique | Toggle | Header style |
|---|---|---:|---|---|---|
| `Table` | `client/data-table.tsx` | 2 | `collapsedFrom` + `ShowMoreCell` + `inert` | none (caller) | `text-sm`, cols ≥2 right-aligned |
| `HistoryTable` | `client/history-table.tsx` | 1 | wraps `Table` | **own** raw `<button>` "Zobrazit starší (n)" (`:30-34`), `outline-none`, no focus style | |
| `MeasurementsTable` | `admin/measurements-table.tsx` | 1 | **re-implements** `lastVisible` + `ShowMoreCell` + `inert` (`:40-56`) | `ShowMoreToggle` "Zobrazit další (n)" | `text-xs` header |
| `InbodyMeasurementsTable` | `admin/inbody-measurements-table.tsx` | 1 | **re-implements** the same (`:35-60`) | `ShowMoreToggle` | `text-xs` header |
| `MealFoodsTable` | `client/meal-foods-table.tsx` | 2 | Collapsible rows | `CollapsibleTrigger` with `outline-none` (`:315`) | |
| `ShowMoreList` / `ShowMoreToggle` / `ShowMoreCell` | `show-more-list.tsx` | 9 | | ghost `Button size="sm"` | |
| Disclosure trigger (P13) | `app/admin/clients/[id]/page.tsx:580`, `admin/training-plans-section.tsx:81` | 2 | | `CollapsibleTrigger … outline-none` | |

**Same:**
- `<table class="w-full text-sm">`, `border-b` rows, `py-2`/`py-1.5`, `tabular-nums` numbers.
- The *same* "keep collapsed rows in the table so columns don't jump" technique, re-implemented 3×.
- An identical `formatDate` in both admin tables (`measurements-table.tsx:12`, `inbody-measurements-table.tsx:13`).

**Different:**
- Header text size (`text-sm` vs `text-xs`).
- Alignment (right vs left for numbers).
- **Toggle label** ("Zobrazit starší" vs "Zobrazit další", and "Skrýt starší" vs "Zobrazit méně").
- **Toggle component**: raw button vs ghost Button vs CollapsibleTrigger. 3 of them have **no focus indicator** (`05` A2).
- No `<th scope>` and no `<caption>` anywhere.

**Similarity:** high. **Confidence:** high.

**Proposal:**
- **`DataTable`** (organism): `columns: {key, header, align, numeric}[]`, `rows`, `initialVisible?`, `emptyState?`, `rowActions?`. It owns the collapse technique and renders its own `DisclosureButton`.
- **`DisclosureButton`** (atom): one label pair ("Zobrazit další (n)" / "Zobrazit méně"), chevron, `aria-expanded`, `aria-controls`, proper focus ring. It covers `ShowMoreToggle`, the HistoryTable button and the P13 triggers.
- **Disappears:** 3 copies of collapse logic, 2 of `formatDate`, 4 toggle variants.

**Mapping:** shadcn **Table** (primitive, *not installed*; `client/data-table.tsx` stands in) for the markup. shadcn's **Data Table** guide (TanStack) is overkill here. Keep a light wrapper. **Collapsible** is used unchanged for P13.

**Impact:** 8 files.

**Risk:** the label wording is a product decision ("starší" means older in time, "další" means more). Pick one per context (06, Q6).

---

## G10 · Badges

**Members:**
- `ui/badge.tsx` (23 importers). Variants in use: `outline` 23 · `wine` 11 · `secondary` 5 · `destructive` 1. Declared but unused at call sites: `default`, `ghost`, `link`; `slate` only through chips.
- P15 "muted" override: `client/event-row.tsx:100`, `admin/booking-order-card.tsx:114`.
- `AssignmentBadge` (`admin/assignment-badge.tsx`): status → variant map.
- `AvailabilityBadge` (`site/availability-badge.tsx`): secondary badge + pulsing emerald dot.

**Different:** the status meanings (paid, waiting, cancelled, confirmed) are encoded ad hoc:
- "Potvrzeno" is `wine` (`booking-order-card.tsx:118`).
- "Čeká na platbu" is `outline` (`:104`).
- "Čeká na vrácení" is `destructive` (`:93`).
- "Storno" is the P15 muted override (`:114`).

**Similarity:** medium. **Confidence:** high.

**Proposal:**
- `Badge` `variant="neutral|outline|muted|brand|success|warning|destructive"` plus `dot?: "success|muted"`, which absorbs AvailabilityBadge's dot.
- **Disappears:** `slate` (moves to G3 `--selected`), `ghost`/`link` (unused), P15.
- Add a **`StatusBadge`** map (molecule) shared by admin and client, so one booking status has one look in both zones.

**Mapping:** shadcn **Badge**. Extend with `muted`/`success`/`warning`.

**Impact:** about 6 call sites + 2 wrappers.

**Risk:** `wine` = "confirmed" relies on the client zone's red. In admin, `wine` is black (`globals.css:113`). Same badge, different meaning per zone (06, Q1).

---

## G11 · Icon chip → `IconChip` (atom)

**Members:** pattern P4, 18 occurrences in 15 files:
- size-8 (10×): `app/admin/page.tsx:354`, `client/notification-center.tsx:56`…
- size-9 (5×): `client/event-row.tsx:85`, `app/client/trenink/page.tsx:39`…
- size-10 (3×): `client/slot-reminder-card.tsx:79`…
- Related: `AvatarCircle` (`client/avatar-circle.tsx`, 3 importers), the same round shape with initials.

**Same:** `rounded-full bg-chip text-chip-foreground`, centered icon. **Different:** only size.

**Similarity:** high. **Confidence:** high.

**Proposal:** `IconChip size="sm|md|lg" icon={…}`, plus `tone` for future status colors. `AvatarCircle` stays separate but shares the size scale.

**Mapping:** shadcn **Avatar** (closest; `AvatarFallback` with an icon). **New atom.**

**Impact:** 15 files. **Risk:** none known.

---

## G12 · Buttons

**Members:**
- `ui/button.tsx` (79 importers). Call-site usage: `size="sm"` 56 · `xl` 21 · `icon-sm` 7. Variants: `outline` 29 · `ghost` 14 · `destructive` 9 · `secondary` 3 · `link` 1.
- `SiteButton` (`site/site-button.tsx`, 10): Button `xl` + link rendering + `inverse`/`inverse-ghost` variants + `data-cta` analytics.
- `SaveButton` (`admin/save-button.tsx`, 3): pending label via `useFormStatus`.
- 42 raw `<button>` elements outside `ui/` (scan in `05`).
- `SITE_BUTTON_*` maps exported so `InlineBookingCta` can mimic SiteButton (`site/site-button.tsx:28-49`).

**Different:**
- The inverse variants exist only in SiteButton.
- Pending-state handling: SaveButton shows "Ukládám…", ConfirmDialog shows "Chvilku…" (`ui/confirm-dialog.tsx:80`), FormDialog shows none.
- `size="xs"`, `lg`, `icon` and `icon-xs` are each used once.

**Similarity:** medium. **Confidence:** high.

**Proposal:**
- `Button` gains `variant="inverse|inverse-ghost"` and a `loading` prop (spinner + `aria-busy`, one Czech label).
- Add **`LinkButton`** (Button + `render={<Link/>}` + external detection). SiteButton becomes `LinkButton` with `size="xl"` + `data-cta`.
- Add **`SubmitButton`** (reads `useFormStatus`), which replaces SaveButton and FormDialog's submit.
- Consider dropping `xs`, `lg` and `icon` (1 use each) or keeping them for shadcn parity.
- **Disappears:** the `SITE_BUTTON_*` exports and the three pending labels.

**Mapping:** shadcn **Button**. Extend it (shadcn has no inverse or loading).

**Impact:** 12 files + 42 raw buttons reviewed (most are legitimately custom).

**Risk:** analytics depends on `data-cta` being present on public CTAs (`site/site-button.tsx:12-13`).

---

## G13 · Empty states → `EmptyState`

**Members:**
- Dashed card P8 (7×, e.g. `client/terminy-lists.tsx:42`, `app/client/prednasky/page.tsx:40`).
- `EmptyScheduleCard` (`client/empty-schedule-card.tsx`): dashed card + IconChip + text + CTA.
- 14 plain `<p className="text-sm text-muted-foreground">Zatím …</p>` lines (e.g. `admin/measurements-table.tsx:31`, `admin/inbody-measurements-table.tsx:34`).

**Different:** the client zone uses a dashed card with icon and CTA; admin uses a bare sentence.

**Similarity:** medium. **Confidence:** medium. Whether admin *should* get the richer look is a design call.

**Proposal:** `EmptyState { icon?, title, description?, action?, variant="card|inline" }`.

**Mapping:** shadcn **Empty** (`empty.tsx`, current registry). **Use as is**, with `variant` for the dashed card.

**Impact:** about 20 sites. **Risk:** low.

---

## G14 · Accordions / disclosure

**Members:**
- `ui/accordion.tsx` (2 importers: `admin/nutrition-plan-editor.tsx`, `client/nutrition-plan.tsx`).
- `site/faq.tsx:27-48` and `site/services-list.tsx:42-79`. Both use `AccordionPrimitive` directly with an almost identical "flush, hairline-divided" style, the same panel transition (`h-[var(--accordion-panel-height)] … duration-300`) and the same focus ring.
- `ui/collapsible` (5 importers) with P13 triggers.

**Different:**
- FAQ and services have bigger type and padding and no background hover.
- Services adds an icon, an image and the `service-nudge` pulse (`globals.css:221`).

**Similarity:** medium (FAQ ↔ services: high). **Confidence:** high.

**Proposal:** `Accordion variant="default|flush"` (`flush` = FAQ/services look), `size="md|lg"`. ServicesList keeps its custom item content inside.

**Mapping:** shadcn **Accordion**. Extend with `variant`.

**Impact:** 2 files. **Risk:** the `service-nudge` animation needs `prefers-reduced-motion` handling (`05` A9).

---

## G15 · Navigation (keep separate)

**Members:**
- `client/bottom-nav.tsx` (mobile, sliding circle).
- `client/desktop-nav.tsx` (md+, sliding pill).
- `admin/admin-sidebar.tsx` on `ui/sidebar.tsx`.
- `site/site-header.tsx` (top bar + mobile Sheet menu).

**Same:**
- Every nav takes a `tabs: {href, label, icon, active}[]`-like model.
- **None sets `aria-current="page"`.** The only `aria-current` in `src` is `app/client/trenink/page.tsx:69`. Rendered HTML of `/`, `/cenik` and `/rezervace` contains 0 `aria-current`.
- Bottom and desktop nav duplicate the sliding-indicator idea with different measuring strategies (constant offsets vs DOM measuring, `client/bottom-nav.tsx:1-3` vs `client/desktop-nav.tsx:10-12`).

**Similarity:** low. Different form factors, intentionally different. **Confidence:** high.

**Proposal:**
- No merge.
- Share a `NavItem` type and an `isActive(pathname, href)` helper.
- Enforce `aria-current="page"` in all four.
- Optionally extract a `SlidingIndicator` primitive for bottom and desktop nav.

**Mapping:** shadcn **Sidebar** (admin, already used), **NavigationMenu** (site header, optional).

---

## Not duplicated (single, keep as feature organisms)

These are large but unique. They should **consume** the library, not be part of it:
- `admin/nutrition-plan-editor.tsx` (2,407 lines)
- `client/intake-wizard.tsx` (1,215)
- `admin/training-plan-days-editor.tsx` (679)
- `admin/training-log-editor.tsx` (607)
- `inbody-radar-chart.tsx` (564)
- `admin/macro-calculator.tsx` (481)
- `admin/week-calendar.tsx` (404)
- `client/nutrition-plan-print.tsx` (326)

Splitting them is a separate refactor and out of scope.
