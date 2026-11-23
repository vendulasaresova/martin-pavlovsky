# 03 · Visual values audit and token proposal

Scope: every `.ts`, `.tsx` and `.css` file under `src/`. Counts are **occurrences of the utility or value in source** (static regex scan at commit `c418d69`), not rendered instances. Proposed CSS: [`tokens-proposal.css`](tokens-proposal.css).

Naming follows **shadcn/ui** conventions (`--background`, `--primary`, `--muted-foreground`, `--radius`…), because that is what the app already uses and the `tricentis-ui` reference was not available (see `01`). Where a tricentis-ui `brand.css` naming exists, the semantic layer below should be renamed to match. Every semantic name here is meant to map 1:1.

---

## 1. Colors

### 1.1 Where color is defined

All color is defined in `src/app/globals.css` as OKLCH custom properties in three scopes:

| Scope | Lines | Role |
|---|---|---|
| `:root` | 57-122 | Light theme (public site, admin, auth) |
| `.dark` | 124-162 | Dark theme (OS-driven via next-themes, `layout.tsx:39`) |
| `.client-theme` | 178-204 | Client zone override, fixed light, real accent color (`app/client/layout.tsx:104`) |

**Hard-coded colors outside `globals.css` are rare:**

| Value | Count | Where | Assessment |
|---|---:|---|---|
| `#f0f3f7` | 1 | `site/service-offers.tsx:181` (`bg-[#f0f3f7]`) | Same color as `.client-theme --background` (`oklch(0.963 0.006 255.5)` ≈ `oklch(0.965 0.006 256)`). **Replace with a token.** |
| `#ad222b` / `#AD222B` | 2 | `globals.css:198`, comment `:170` | The only brand red. Lives only in `.client-theme`. |
| `#ffffff` | 2 | `globals.css:199` | `--wine-foreground` in the client theme. Equal to `oklch(1 0 0)` used elsewhere. |
| `oklch(…75)` gradient | 3 | `app/style-guide/page.tsx:308` | Style-guide demo only ("Glass efekt"). Not a token. |

**Raw Tailwind palette utilities** (bypassing tokens): 54 occurrences of 27 distinct values.

| Group | Utilities (count) | Where | Assessment |
|---|---|---|---|
| **Success** | `bg-emerald-500` (4), `text-emerald-600` (4), `text-emerald-400` (3) | `admin/training-log-editor.tsx:189,330`, `admin/training-workspace.tsx:53,62`, `inbody-detail-dialog.tsx:61`, `client/training-schedule-sections.tsx:130`, `site/availability-badge.tsx:23,28` | **No `--success` token exists.** Needs one. |
| **Warning** | `text-amber-600`, `text-amber-400`, `bg-amber-500` (1 each) | `admin/training-workspace.tsx:52,61` | **No `--warning` token exists.** |
| **"Selected chip" slate** | `bg-slate-700` (2), `bg-slate-600` (2), `/90` variants (4), `border-slate-*` (2) | `ui/badge.tsx:24` (variant `slate`), `category-filter.tsx:63` | `slate-700` = `oklch(0.372 0.039 257)` has the same lightness as `--chart-4` (`0.371 0.016 256`). Replace with a semantic `--selected` token. |
| Overlay scrim | `bg-black/10` (3) | `ui/dialog.tsx:34`, `ui/sheet.tsx:29`, `ui/drawer.tsx:39` | Fine, but tokenize as `--overlay`. |
| Photo overlays | `text-white*`, `bg-white/*`, `bg-black/*`, `from-black/55` (≈20) | `app/login/page.tsx:91-100`, `app/(marketing)/page.tsx:117`, style-guide | Legitimate on-photo colors. Tokenize as `--on-image` / `--scrim`. |

**Semantic token usage** (1,555 utilities in `.tsx`/`.ts`): `muted-foreground` 515 · `foreground` 286 · `destructive` 114 · `muted` 106 · `border` 69 · `input` 49 · `primary` 47 · `background` 43 · `ring` 42 · `primary-foreground` 28 · `chip` 27 · `wine` 26 · `chip-foreground` 24 · `inverse-foreground` 24 · `accent-foreground` 19 · `card` 19 · `sidebar-*` ≈50 · `popover` 13 · `accent` 12 · `inverse` 11 · `secondary` 7 · `secondary-foreground` 3 · `wine-foreground` 2 · `card-foreground` 1.

> Observation: `secondary` (7) and `accent` (12) are barely used and **identical in value to `muted`** in light mode (`globals.css:80,82` both `0.93 0.008 256`; `accent` `0.94`). In dark mode all three are `0.26 0.013 256` (`:133,135,137`). They are kept only because shadcn primitives reference them.

**Opacity modifiers** used as ad-hoc tints (top): `ring-foreground/10` 33 (the Card/Dialog hairline) · `bg-muted/50` 31 · `ring-ring/50` 23 (focus ring, see `05`) · `bg-destructive/10` 18 · `bg-input/30` 10 · `border-border/60` 8 · `bg-background/90` 7. `ring-foreground/10` and `bg-destructive/10` are stable enough to become tokens (`--hairline`, `--destructive-subtle`).

### 1.2 Near-duplicate values → one primitive

All neutrals sit on one hue (256) with chroma 0–0.019. The 37 distinct OKLCH values in `globals.css` collapse into **11 neutral steps + 2 reds + white/black**:

| Proposed primitive | Merges these current values (L C H) | Used by (current tokens) |
|---|---|---|
| `--gray-0` `oklch(1 0 0)` | `1 0 0`, `0.985 0 0`, `#ffffff` | card, popover, primary-foreground, sidebar, sidebar-primary-foreground (dark), wine-foreground |
| `--gray-50` `oklch(0.965 0.006 256)` | `0.965 0.006 256`, `0.97 0.004 256`, `0.97 0 0`, `#f0f3f7` | background, inverse-foreground, dark foreground, dark wine |
| `--gray-100` `oklch(0.935 0.008 256)` | `0.93 0.008`, `0.93 0.006`, `0.94 0.008`, `0.94 0.007`, `0.945 0.007` | muted, secondary, accent, client chip, sidebar-accent, dark primary |
| `--gray-200` `oklch(0.89 0.009 256)` | `0.88 0.01`, `0.885 0.009`, `0.9 0.008`, `0.9 0.009`, `0.87 0.01` | border, input, sidebar-border, client accent, chart-1 |
| `--gray-400` `oklch(0.69 0.016 256)` | `0.68 0.016`, `0.7 0.016`, `0.7 0.015` | ring, sidebar-ring, dark muted-foreground |
| `--gray-500` `oklch(0.556 0.019 256)` | `0.556 0.019`, `0.56 0.019` | chart-2, dark ring |
| `--gray-600` `oklch(0.47 0.018 256)` | `0.45 0.018`, `0.5 0.019`, `0.439 0.018`, `slate-600` (`0.446 0.037`) | muted-foreground (light/client), chart-3 |
| `--gray-700` `oklch(0.371 0.016 256)` | `0.371 0.016`, `slate-700` (`0.372 0.039`) | chart-4, "selected chip" |
| `--gray-800` `oklch(0.26 0.013 256)` | `0.26 0.013`, `0.269 0.012` | dark muted, secondary, accent, chart-5 |
| `--gray-900` `oklch(0.19 0.01 256)` | `0.19 0.01`, `0.18 0.01` | dark card, popover, inverse, sidebar-primary |
| `--gray-950` `oklch(0.15 0.008 256)` | `0.145 0.008`, `0.16 0.009`, `0.145 0 0` | foreground, primary, client foreground, wine (placeholder) |
| `--red-600` `oklch(0.577 0.245 27.3)` | destructive (light) | destructive |
| `--red-400` `oklch(0.704 0.191 22.2)` | destructive (dark) | destructive |
| `--brand-600` `oklch(0.489 0.174 23.7)` = `#ad222b` | client `--wine` | accent / CTA |

**Confidence: high** for most groups (ΔL ≤ 0.02, identical hue). Two groups are wider and need review by eye:
- **`gray-200`** spans L 0.87 to 0.9 (border vs chart-1).
- **`gray-600`** spans L 0.439 to 0.5. It merges light `muted-foreground` (0.45) with client `muted-foreground` (0.5). The client value was likely chosen lighter on purpose. **Open question.**
- **`--wine` is grayscale** (`0.145 0 0`) outside the client zone, by design ("color pass comes later", `globals.css:107-112`). It is a placeholder, not a value to preserve.

**Two reds coexist:**
- `--destructive` is `oklch(0.577 0.245 27.3)`, from shadcn's default.
- The brand red `#ad222b` is `oklch(0.489 0.174 23.7)`.

They are close in hue (27° vs 24°). In the client zone a red CTA and a red error look alike. **Open question:** derive destructive from the brand red, or move destructive further away in hue?

### 1.3 Missing semantic tokens

| Need | Evidence | Proposal |
|---|---|---|
| Success | emerald ×11 (above) | `--success`, `--success-foreground`, `--success-subtle` |
| Warning | amber ×3 | `--warning`, `--warning-foreground` |
| Selected / pressed state | 5 different "selected" fills across 8 toggle implementations (see `04` § Choice controls) | `--selected`, `--selected-foreground` |
| Brand accent everywhere | `--wine` grayscale outside client zone | Rename `--wine` → `--brand` (keeps `bg-wine` alias during migration) |
| Hairline | `ring-foreground/10` ×33 | `--hairline` |
| Destructive tint | `bg-destructive/10` ×18 | `--destructive-subtle` |
| Overlay scrim | `bg-black/10` ×3 | `--overlay` |

---

## 2. Typography

**Font families:** Geist Sans (`--font-sans`, `globals.css:60`) and Geist Mono (`--font-mono`, `:11`). `--font-heading` is an alias of sans (`:12`). There is **no display or serif face**.

**Font sizes** (791 occurrences, 13 distinct):

| Utility | px | Count | Note |
|---|---:|---:|---|
| `text-xs` | 12 | 194 | |
| `text-sm` | 14 | 440 | Default UI size (Card, Dialog, Button) |
| `text-base` | 16 | 13 | Inputs on mobile (`ui/input.tsx:12` `text-base md:text-sm`) |
| `text-lg` | 18 | 54 | Section headings |
| `text-xl` | 20 | 3 | **Barely used.** Candidate to drop. |
| `text-2xl` | 24 | 37 | Page titles |
| `text-3xl` | 30 | 20 | |
| `text-4xl` | 36 | 9 | Marketing hero |
| `text-5xl` | 48 | 5 | Marketing hero (sm+) |
| `text-[10px]` | 10 | 7 | Chart axis/labels: `measurement-chart.tsx:200`, `single-metric-trend-chart.tsx:146`, `inbody-composition-chart.tsx:147`, `client/progress-line-chart.tsx:143`, `inbody-score-card.tsx:93`, `nutrition-macro-ring.tsx:108`, `admin/week-calendar.tsx:321` |
| `text-[11px]` | 11 | 4 | `inbody-radar-chart.tsx:486`, `admin/admin-sidebar.tsx:67`, `admin/training-log-editor.tsx:476`, `site/service-offers.tsx:235` |
| `text-[0.8rem]` | 12.8 | 3 | `ui/button.tsx:26` (size `sm`), `ui/calendar.tsx:93,102` (shadcn defaults) |
| `text-[15px]` | 15 | 2 | `site/faq.tsx:49`, `site/service-offers.tsx:235` |

**Grouping:**
- `10px` and `11px` become one token, **`text-2xs` (11px)**, for chart and micro labels.
- `0.8rem` becomes **`text-xs`** (12px vs 12.8px, invisible difference). **Confidence: medium.** It changes shadcn's `Button size="sm"`, so check it visually.
- `15px` becomes `text-sm` or `text-base`, depending on the FAQ design intent. **Open question.**

**Font weight:** `font-medium` 287 · `font-semibold` 74 · `font-normal` 23 · `font-bold` 1 (print view h1, `client/nutrition-plan-print.tsx:294`).

**Letter spacing:**
- `tracking-tight` 107: every heading.
- `tracking-[0.14em]` 2, plus the `Eyebrow` component (`ui/eyebrow.tsx:15`).
- `tracking-[0.12em]` 3 (`site/site-footer.tsx:26`, …).
- `tracking-wide` 1.

The values **0.12em and 0.14em are the same "eyebrow" role**. Make them one `--tracking-eyebrow: 0.14em`.

**Line height:** almost never set (9 occurrences), so Tailwind's per-size defaults apply. Fine.

**Heading roles are inconsistent across zones.** This is the biggest typography finding.

| Role | Admin | Client zone | Public site |
|---|---|---|---|
| Page title (h1) | `text-2xl font-medium tracking-tight` (12×) | `text-2xl sm:text-3xl font-semibold tracking-tight` (6×), **plus** `text-lg font-medium` (6×), `text-3xl font-medium` (3×), `text-4xl font-bold` (1×, print view) | `text-4xl sm:text-5xl font-medium` (3×) |
| Section (h2) | `text-lg font-medium` (8×) and `text-lg font-semibold` (4×) | `text-lg font-semibold` (8×) | `text-3xl font-medium` (3×) |
| Card title (h3) | `text-sm font-medium` (9×) | `text-lg font-semibold` (3×) or `font-medium` (3×) | `font-medium` (4×) |

Source: scan of every `<h1>`–`<h4>` with a `className` in `src/**/*.tsx`. Proposal: 5 type roles (`display`, `title`, `heading`, `subheading`, `label`) plus `eyebrow`, each with **one weight**. See `tokens-proposal.css` § Typography and `04` § Headings.

---

## 3. Spacing

The app uses **Tailwind's 4px scale with no custom spacing tokens**. Arbitrary spacing values are almost absent: only negative micro-offsets inside shadcn's `ui/calendar.tsx` and `ui/combobox.tsx`.

| Property | Distinct | Total | Top values |
|---|---:|---:|---|
| gap / space | 27 | 1,013 | `gap-1.5` 204 · `gap-2` 190 · `gap-3` 171 · `gap-4` 147 · `gap-1` 90 · `gap-6` 64 · `gap-0.5` 46 |
| padding | 81 | 753 | `py-2` 87 · `px-3` 49 · `py-1.5` 38 · `px-6` 37 · `p-4` 29 |
| margin | 46 | 151 | `mx-auto` 40 · `mt-2` 23 |

- **There are no 7/8/9px-style clusters.** All values are on the scale.
- The scale is wide (27 gap values). In practice it reduces to **0.5, 1, 1.5, 2, 3, 4, 6, 8, 12, 16**. The rest are rare: `gap-2.5` 16, `gap-5` 11, `gap-7` 2, `gap-20` 1.
- **One component-level spacing token already exists and works well:** `--card-spacing` (`ui/card.tsx:31`: 4 by default, 3 for `size="sm"`, overridden to 8 at `inbody-score-card.tsx:155,192`). This pattern is worth adopting for Dialog and Sheet padding too. Today Dialog uses `p-4` and the client sheets use `px-6 py-6` / `pl-6 pr-12` (patterns P1/P2 in `02`).

---

## 4. Radius

Base: `--radius: 0.5rem` (`globals.css:98`). Scale `sm`–`4xl` is derived as multiples (`:48-54`).

| Utility | Resolves to | Count | Note |
|---|---|---:|---|
| `rounded-full` | pill | 98 | Buttons, chips, avatars, slot pills |
| `rounded-lg` | 8px | 64 | Inputs, selects, small alerts |
| `rounded-xl` | 11.2px | 61 | Card (base), Dialog, large alerts |
| `rounded-2xl` | 14.4px | 40 + 10 via `<Card className="rounded-2xl">` | Elevated card (client zone) |
| `rounded-md` | 6.4px | 22 | Menu items |
| `rounded` | 4px | 9 | |
| `rounded-3xl` | 17.6px | 7 | Hero cards (`client/intake-prompt-card.tsx:28`) |
| `rounded-sm` | 4.8px | 3 | |
| `rounded-4xl` | 20.8px | 2 | **Badge** (`ui/badge.tsx:8`). With `h-5` it renders as a pill, the same result as `rounded-full`. |
| `rounded-[calc(var(--radius)-3px)]`, `-5px`, `[2px]`, `[4px]`, `[min(var(--radius-md),10px)]` | 3, 5, 2, 4, ≤10px | 6 | shadcn primitive internals (`ui/checkbox.tsx:13`, `ui/select.tsx:44`, …) |

**Findings:**
- **Two card radii for one component.** `Card` defaults to `rounded-xl`; `elevated` switches to `rounded-2xl` (`ui/card.tsx:31-32`). In addition, 10 call sites add `rounded-2xl` by hand to a *non-elevated* card (`client/event-row.tsx:80`, `client/slot-reminder-card.tsx:76`, …). See `04` § Cards.
- The arbitrary radii become `--radius-xs` (2px) and `--radius-sm`.
- **Proposal:** a fixed scale of `xs 2` · `sm 4` · `md 6` · `lg 8` · `xl 12` · `2xl 16` · `3xl 20` · `full`. Use it directly rather than as multiples of `--radius`, because multiples give awkward 11.2/14.4/17.6px values. **Confidence: medium.** It shifts xl/2xl/3xl by about 1px.

---

## 5. Shadows / elevation

| Utility | Count | Where |
|---|---:|---|
| `shadow-xs` | 1 | `admin/nutrition-plan-editor.tsx:336` |
| `shadow-sm` | 6 | Segmented-control "selected" thumb (`admin/training-workspace.tsx:157`, `app/client/trenink/page.tsx:72`), `site/site-header.tsx:108`, sidebar |
| `shadow-md` | 6 | Popovers and menus (`ui/popover.tsx:40`, `ui/select.tsx:86`, `ui/dropdown-menu.tsx:44`), interactive Card rest |
| `shadow-lg` | 9 | Interactive Card hover (`ui/card.tsx:34`), Drawer, Sheet, toast, bottom nav, cookie bar |
| `shadow-xl` | 1 | `site/app-screenshot.tsx:36` |
| `shadow-none` | 6 | Resets inside input-group/combobox |
| arbitrary | 2 | `shadow-[0_0_0_1px_var(--sidebar-border)]` in `ui/sidebar.tsx` (shadcn) |

Proposal: four elevation tokens, `--elevation-1` (thumb), `--elevation-2` (popover/menu), `--elevation-3` (overlay panel/toast) and `--elevation-4` (marketing imagery), plus `--hairline` for the `ring-1 ring-foreground/10` border substitute (33×).

---

## 6. Z-index

| Value | Count | Where |
|---|---:|---|
| `z-0` | 3 | `site/app-screenshot.tsx:24` (local stacking) |
| `z-10` | 12 | `ui/calendar.tsx:212`, sticky in-component layers |
| `z-20` | 2 | `site/app-screenshot.tsx:26` |
| `z-40` | 4 | Fixed headers/nav: `app/admin/layout.tsx:37`, `client/bottom-nav.tsx:28` |
| `z-50` | 22 | Every overlay (dialog, sheet, drawer, popover, select, toast viewport) **and** `top-progress-bar.tsx:66` |
| `z-[calc(1000-var(--toast-index))]` | 1 | `ui/toast.tsx:44` (inside the toast viewport) |

Overlays, popovers and the progress bar all share `z-50`, so stacking depends on DOM order. That is fine today because popovers portal after dialogs. Proposed named layers: `--z-base 0` · `--z-raised 10` · `--z-sticky 40` · `--z-overlay 50` · `--z-popover 60` · `--z-toast 70` · `--z-progress 80`. **Confidence: medium.** Today's behaviour works, so this is preventive.

---

## 7. Breakpoints

- **CSS:** Tailwind defaults. `sm:` 153 · `lg:` 62 · `md:` 32 · `2xl:` 6 · `xl:` 1 · one arbitrary `min-[420px]:`. The app also uses **container queries** (`@md:`) in `site/public-order-sheet.tsx:461`.
- **JS:** `768px` is hard-coded in `useMediaQuery("(min-width: 768px)")` 9× (pattern P3 in `02`) and in `hooks/use-mobile.ts:3` (`MOBILE_BREAKPOINT = 768`). That duplicates Tailwind's `md` with no shared source. Proposal: export one `BREAKPOINTS` constant, or better, one `useIsDesktop()` hook, used by every responsive sheet.

---

## 8. Motion

| Value | Count | Where |
|---|---:|---|
| `duration-100` | 7 | Dialog zoom (`ui/dialog.tsx:61`) |
| `duration-150` | 2 | Overlay fade |
| `duration-200` | 15 | Sheet/drawer exit, chevron rotate |
| `duration-[250ms]` | 1 | Toast content (`ui/toast.tsx:64`) |
| `duration-300` | 13 | Sheet/drawer enter, accordion panels (`site/faq.tsx:48`) |
| `duration-[4000ms]` | 1 | Route progress bar crawl (`top-progress-bar.tsx:73`) |
| easing `cubic-bezier(0.22,1,0.36,1)` | 2 | Toast (`ui/toast.tsx:61,64`) |
| `@keyframes service-nudge` | 1 | `globals.css:221-237`, infinite 2s pulse on `site/services-list.tsx:73` |
| `animate-ping` | 1 | `site/availability-badge.tsx:23`, infinite |

Proposal: `--duration-fast 100` · `--duration-base 200` · `--duration-slow 300` · `--ease-out-expo cubic-bezier(0.22,1,0.36,1)`. **No `prefers-reduced-motion` handling exists anywhere in `src`** (grep: 0 hits for `motion-reduce` / `motion-safe` / `prefers-reduced-motion`). See `05`.

---

## 9. Theme modes and density

**Dark mode: yes, partially.**
- `.dark` defines a full token set (`globals.css:124-162`).
- It is activated only by the OS (`defaultTheme="system"`). The only `ThemeToggle` is on `/style-guide`.
- The client zone **ignores dark mode by design** (`.client-theme` re-declares light values, `globals.css:164-177`).
- `dark:` variant utilities still apply inside `.client-theme` when the OS is dark, because `@custom-variant dark (&:is(.dark *))` matches any descendant of `<html class="dark">`. Example: `ui/button.tsx:13` `dark:bg-input/30` on outline buttons. In the client zone that would tint outline buttons with the *light* `--input` at 30 %, instead of using `bg-background`.
- **Confidence: medium.** Inferred from the CSS cascade, not verified in a browser. To verify: open `/client` with the OS in dark mode and compare an outline button with `/style-guide` in light mode.

**Density: two de-facto densities, not tokenized.**
- **Dense (admin):** `Button size="sm"` (56 call sites, h-7), h-8 inputs, `Card size` default.
- **Comfortable (site and client):** `Button size="xl"` (21 call sites, h-10, `ui/button.tsx:28-32` documents this as the "web" size), roomy sheets.

A `data-density="compact|comfortable"` attribute on the zone layout, driving `--control-height` and the paddings, would replace the per-call-site `size` choice. **Open question.**

---

## 10. Proposed token architecture (summary)

```
primitives  (brand-agnostic, never used directly in components)
  --gray-0 … --gray-950 (hue 256)   --red-400/600   --brand-600   --green-*   --amber-*
semantic    (what components use; re-mapped per theme: :root / .dark / .client-theme)
  surface:  --background --card --popover --muted --inverse --chip --overlay
  text:     --foreground --muted-foreground --*-foreground
  action:   --primary --brand --selected --destructive
  status:   --success --warning --destructive (+ -subtle tints)
  line:     --border --input --hairline --ring
  data:     --chart-1…5
component   (only where a component needs a knob)
  --card-spacing  --control-height  --sheet-padding-x
scales
  --radius-*  --elevation-*  --z-*  --duration-*  --ease-*  --tracking-eyebrow  --text-2xs
```

Full proposal with values for light, dark and client: [`tokens-proposal.css`](tokens-proposal.css).
