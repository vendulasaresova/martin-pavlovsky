# 06 · Recommendation, repo structure, migration plan, open questions

## 1. New separate repo, or extend the reference library?

**Recommendation: neither for now. Build an in-repo design system inside this app** (a dedicated `src/design-system/` folder, or `src/components/ui` promoted and documented). Re-evaluate extraction to a package once a second consumer exists.

**Reasoning**

| Factor | Finding | Points to |
|---|---|---|
| Number of consumers | 1 app (3 zones in one Next.js project, no monorepo, `01`) | In-repo |
| Stack match with the reference | Already shadcn/ui + Tailwind v4 + CSS variables + cva. The **only stack difference** from a "React, Tailwind v4, shadcn/ui, Radix" target is **Base UI instead of Radix** (`ui/button.tsx:1`, `ui/dialog.tsx:4`). | Structure and API conventions can be adopted as-is |
| Visual distance from a corporate library | Own brand: cool neutral hue 256, Geist, pill buttons, red `#ad222b` accent, Czech copy (`03`). Nothing would be shared visually with a third-party brand. | Not "extend tricentis-ui" |
| Token maturity | Brand accent is still a placeholder (`--wine` grayscale outside the client zone, `globals.css:107-113`), and status tokens don't exist yet | Stabilize in place before publishing anything |
| Cost of a package | Versioning, build, publishing and two-repo PRs for a single-developer project | In-repo |

**About tricentis-ui:** it was not available for this analysis. If the intent is that this app's components should *live in* tricentis-ui, the answer depends on whether tricentis-ui is meant to host multiple brands (themeable tokens) and on whether it uses Radix. Base UI and Radix primitives are not interchangeable without rewriting every `ui/*` file. **Confidence in "don't extend": medium**, pending answers to Q7/Q8 below.

**When to extract to a package:** when a second app (for example a separate booking micro-site or a mobile web app) needs the same components. The folder layout below is designed so that extraction is a move, not a rewrite.

## 2. Proposed structure (in-repo, mirrors shadcn conventions)

```
src/design-system/
  README.md                  principles, levels, how to add a component
  AGENTS.md                  rules for coding agents (token-only colors, a11y checklist, Czech strings)
  tokens/
    tokens.css               from analysis/tokens-proposal.css (primitives → semantic → scales → @theme)
  lib/
    cn.ts                    (moved from src/lib/utils.ts, re-exported)
    use-is-desktop.ts        single breakpoint hook (replaces 9× useMediaQuery("(min-width: 768px)") + use-mobile.ts)
    format.ts                formatShortDate, formatDate, formatNumber (5 duplicates today)
    strings.ts               library UI strings in Czech ("Zavřít", "Zobrazit další (n)"…)
  atoms/
    button.tsx  link-button.tsx  submit-button.tsx
    badge.tsx  status-badge.tsx  icon-chip.tsx  eyebrow.tsx
    input.tsx  textarea.tsx  checkbox.tsx  label.tsx  separator.tsx  skeleton.tsx
    disclosure-button.tsx
  molecules/
    field.tsx  fieldset.tsx  select.tsx  combobox.tsx  date-picker-field.tsx  time-picker-field.tsx
    toggle-group.tsx  alert.tsx  empty-state.tsx  card.tsx  tile.tsx
    accordion.tsx  collapsible.tsx  tabs.tsx  tooltip.tsx  popover.tsx  dropdown-menu.tsx  calendar.tsx
    page-header.tsx  section-header.tsx  chart-legend.tsx
  organisms/
    dialog.tsx  alert-dialog.tsx  sheet.tsx  form-dialog.tsx  toast.tsx  sidebar.tsx
    data-table.tsx  line-chart.tsx  slot-picker.tsx
  index.ts                   public entry: export * from each level
  atoms/index.ts  molecules/index.ts  organisms/index.ts   level entry points
```

Rules:
- Feature components (`src/components/admin|client|site`) import **only** from `@/design-system`.
- `@/components/ui/*` stays as re-export shims during the migration.
- `/style-guide` (`src/app/style-guide/page.tsx`) becomes the living catalogue: one section per component, all variants, light, dark and client theme.
- `components.json` `aliases.ui` is pointed at `@/design-system`, so `shadcn add` lands there. Add each new shadcn component by hand-merging it onto the Base UI variant (`style: base-nova`).

## 3. Migration order (tokens → atoms → molecules → organisms)

Ordered by **impact ÷ risk**. Each step ships on its own and leaves the app working. Estimates are call sites to touch, from `04`.

| Step | Work | Touches | Impact | Risk | Why here |
|---|---|---|---|---|---|
| **0** | Folder + shims + `/style-guide` sections. No visual change. | ~0 | Enables everything | None | Groundwork |
| **1** | **Tokens:** introduce primitives + semantic layer; values identical to today **except** the a11y fixes `--ring` (full opacity) and `--destructive` 0.53. Add `--success/--warning/--selected/--brand/--hairline`. Keep `--wine` as an alias. | `globals.css` only | Fixes A1, A3 globally | Low: 2 intentional visual changes | Highest leverage, single file |
| **2** | Replace raw palette: emerald/amber → `success/warning`, slate → `selected`, `#f0f3f7` → token | 8 files | Fixes A8 | Low | Small, mechanical |
| **3** | **Atoms:** `IconChip`, `DisclosureButton`, `Badge` variants (`muted`, `success`, `warning`; drop `slate`), `Button` `loading`/`inverse`, `LinkButton`, `SubmitButton`, Czech close label | ~35 files | Fixes A2, A7; removes P4, P13, P15 | Low | Pure presentation |
| **4** | **`Field` / `Fieldset`** | ~112 wrappers / 30 files | Fixes A6 (50 orphan labels) | Low-medium: multi-control fields need fieldsets | Biggest single a11y win |
| **5** | **`Alert`** (+ `ErrorBanner` on top), **`EmptyState`** | ~35 sites | Fixes A5 | Low | |
| **6** | **`ToggleGroup`** (chip / segmented / card) | 9 files | Fixes A4 (partly), A12 | Medium: multi-select filter logic, one selected color needs a design decision (Q2) | Needed before SlotPicker |
| **7** | **`Card` variants**, `PageHeader`, `SectionHeader`, `PageContainer`, type roles | ~70 files (`elevated` codemod) | Removes ad-hoc radius and heading drift | Medium: visual change in whichever zone changes weight (Q3) | Needs Q3 answered |
| **8** | **Organisms, overlays:** responsive `Sheet` + `SheetHeader/Body/Footer`, retire `ui/drawer.tsx`, `AlertDialog` | ~30 files | Removes P1–P3; one overlay model | Medium: admin drawer footer margins, `keepMounted` | Highest file count among organisms |
| **9** | **`SlotPicker`** | 3 files | Fixes A4 on the booking path | Medium: analytics, layout reservation | Revenue path; do it carefully, after 6 |
| **10** | **`DataTable`**, **`LineChart`** | 8 files | Removes 3× collapse logic, 4× chart scaffolding | Medium: hover callback, wording (Q6) | Least user-visible, most code removed |
| **11** | Delete dead code: `inbody-body-map.tsx`, `theme-toggle-icon.tsx`, `ui/progress.tsx`; remove shims | 3 + shims | Hygiene | None | Last |

The **color pass** (real brand accent outside the client zone) is not a migration step. It is a design decision (Q1). After step 1 it becomes a one-line change of `--brand` in `:root`.

## 4. Open questions for a human (designer / product)

| # | Question | Why it matters | Evidence |
|---|---|---|---|
| Q1 | **Is `#ad222b` the brand color for the whole product** (site + admin), or only for the client zone? Today `--wine` is black outside the client zone, so the same "Potvrzeno" badge is red in one zone and black in another. | Decides the `--brand` value in `:root` and the meaning of `wine` badges | `globals.css:107-113,198`; `admin/booking-order-card.tsx:118` |
| Q2 | **One color for "selected"** in chips, segmented controls and slots: dark gray (`slate-700`-like), primary (near-black) or brand red? | 5 different styles today | `04` G3 |
| Q3 | **Heading weight: `medium` or `semibold`?** Admin uses medium, the client zone semibold. And which h1 size does the client zone use (4 variants today)? | Unifies type roles across zones | `03` §2 |
| Q4 | **Accept darker input borders** (`--input` from 1.43:1 to about 3:1) for WCAG 1.4.11? | Visible change to every form | `05` A11 |
| Q5 | **Make density explicit** (`data-density` per zone) instead of choosing `Button size` per call site? | Simplifies the API; changes how admin is built | `03` §9 |
| Q6 | **"Zobrazit starší" vs "Zobrazit další"**: one wording for collapsed lists, or context-specific? | `DisclosureButton` copy | `04` G9 |
| Q7 | **What is tricentis-ui's role here?** Structural template only (assumed) or the intended home for these components? | Changes the section 1 recommendation | `01` reference note |
| Q8 | If tricentis-ui is the home: **does it use Radix?** This app is on Base UI. Mixing the two needs a primitive-layer rewrite. | Feasibility and cost | `ui/*.tsx` imports |
| Q9 | **Should dark mode be offered to users** (toggle), stay OS-only, or be dropped for the site and admin? The client zone is fixed light. | Whether to maintain `.dark` tokens at all | `03` §9; `theme-toggle.tsx` is used only by `/style-guide` |
| Q10 | **Light muted text:** keep the client zone's lighter `--muted-foreground` (0.5) or align with the rest (0.45)? Both pass AA. | One `gray-600` step vs two | `03` §1.2 |
| Q11 | **Admin empty states:** keep plain sentences or use the client zone's dashed card with an icon? | `EmptyState` default variant | `04` G13 |
| Q12 | **Animated affordances** (pulsing availability dot, services "+" nudge): keep with reduced-motion support, limit to a few iterations, or remove? | WCAG 2.2.2 | `05` A9 |

## 5. What would raise confidence

- **Browser pass** on `/`, `/rezervace`, `/client` (as `jana.demo`) and `/admin` covering:
  - keyboard walk-through,
  - VoiceOver on the booking flow (A4, A5),
  - OS dark mode on `/client` (`03` §9),
  - a dashed card outside `.client-theme` (`04` G7).
- **Visual diff screenshots** before and after step 1 (tokens) on the same four pages.
- Access to **tricentis-ui** README/AGENTS/brand.css, so the token names and folder levels can be aligned exactly (Q7/Q8).
