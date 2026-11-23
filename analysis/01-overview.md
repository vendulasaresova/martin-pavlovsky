# 01 · Overview: martinpavlovsky.cz UI

Analysis of the UI layer of the `studio` app (repo `martin-pavlovsky`, commit `c418d69`, 2026-11-05) as input for a component library / design system.

> **Reference note.** The brief asks for `tricentis-ui` as the reference. That repo was **not available** in this workspace (searched `~` to depth 3). By agreement with the owner, the reference used instead is **shadcn/ui (style `base-nova`, Base UI primitives)**, which this app already uses (`components.json:3`). Everywhere the brief says "map to tricentis-ui", this analysis maps to shadcn/ui. Token names follow shadcn's convention. Decisions that depend on tricentis-ui are listed as open questions in `06-recommendation.md`.

## Stack

| Concern | Finding | Evidence |
|---|---|---|
| Framework | Next.js **16.3.2** (App Router, RSC), React **19.2.8** | `package.json` |
| Styling | **Tailwind CSS v4** (`@tailwindcss/postcss`), CSS variables, `@theme inline` | `src/app/globals.css:1-55` |
| Component base | **shadcn/ui** CLI v4, style `base-nova`, `baseColor: neutral`, `cssVariables: true` | `components.json:3-10` |
| Headless primitives | **Base UI** (`@base-ui/react` ^1.7), **not Radix** | `src/components/ui/button.tsx:1`, `ui/dialog.tsx:4` |
| Variants | `class-variance-authority` + `tailwind-merge` via `cn()` | `ui/button.tsx:2`, `ui/badge.tsx:3` |
| Animation | `tw-animate-css` + `shadcn/tailwind.css` | `globals.css:2-3` |
| Icons | `lucide-react` | `components.json` `iconLibrary` |
| Fonts | Geist Sans / Geist Mono, self-hosted via `geist` package | `src/app/layout.tsx:6-7`, `globals.css:60` |
| Charts | `@visx/shape`, `@visx/scale`, `@visx/curve` (hand-built SVG, no chart lib) | `src/components/measurement-chart.tsx:3-5` |
| Other UI deps | `react-day-picker` (Calendar), Tiptap (rich text), `qrcode`, `next-themes` | `package.json` |
| Theming | `next-themes`, `attribute="class"`, `defaultTheme="system"` | `src/app/layout.tsx:39` |
| Monorepo | **No.** Single Next.js app, single `package.json`, no workspaces | `package.json` |

## Where UI lives

```
src/
  app/                 48 route files; pages also hold inline UI (headers, rows, stat blocks)
  components/
    ui/          30    shadcn primitives (+ 3 local additions: eyebrow, tile, confirm-dialog, toast, drawer)
    admin/       55    admin back-office (/admin)
    client/      28    client zone (/client)
    site/        21    public marketing site
    booking/      2    public booking widget
    *.tsx        21    shared across zones (charts, InBody, fields, filters)
  hooks/          3    use-chart-hover, use-media-query, use-mobile
```

- **Shared library:** `src/components/ui/` is the de-facto shared library (shadcn primitives). There is no separate package.
- **Living style guide:** `/style-guide` (`src/app/style-guide/page.tsx`, 336 lines, `robots: noindex` at line 19) shows colors, type, buttons, badges, tiles and the theme toggle.
- **Size:** 154 component files, 23,913 lines in `src/components`. 3 files are dead code and 1 is used only by the style guide (see `02`).

## Products sharing the code

One codebase serves **three UI zones** with one token set:

| Zone | Routes | Theme behaviour | Typical density |
|---|---|---|---|
| Public site | `src/app/(marketing)/*` | `:root` / `.dark` (follows OS) | Roomy (`Button size="xl"`, `PageSection`) |
| Client zone (KZ) | `src/app/client/*` | **Scoped override `.client-theme`**, fixed light, red accent `#ad222b` (`globals.css:178-204`, applied at `src/app/client/layout.tsx:104`) | Roomy, cards without rings |
| Admin | `src/app/admin/*` | `:root` / `.dark` (follows OS) | Dense (`Button size="sm"`, h-8 inputs) |

There is no multi-tenant or multi-product reuse beyond these zones.

## One-page summary

1. **Healthy foundation.** It is already shadcn + Tailwind v4 + CSS variables, and semantic tokens are used heavily: 1,555 semantic color utilities against **5 hard-coded hex values** and 54 raw-palette utilities in all of `src`. Charts read colors from CSS variables. Migrating to a component library is mostly **consolidation, not rewrite**.
2. **The main duplication is in patterns, not primitives.** Primitives are used consistently: `Button` in 79 files, `Card` in 47. The duplication sits one level up:
   - **Overlays:** Dialog, Drawer and Sheet are 3 overlay primitives. Drawer and Sheet are near-copies, and the responsive "right on desktop, bottom on mobile" logic is re-implemented in 8 client files.
   - **Choice chips / toggle buttons:** at least 8 hand-rolled `<button aria-pressed>` implementations with 5 different "selected" styles.
   - **Time-slot pickers:** 3 near-identical implementations.
   - **Line charts:** 4 near-identical scaffolds.
   - **Data tables:** 4 implementations of one "collapsed older rows" table.
   - **Inline alerts:** 3 implementations with 2 shapes.
   - **Page and section headings:** a different weight per zone.
   - **Sheet header/body layout:** copied 10×.
3. **Tokens:**
   - The neutral scale is coherent (OKLCH, hue 256).
   - The brand accent is still a placeholder: `--wine` is grayscale globally and red only in the client zone (`globals.css:107-113`, `198`).
   - Status colors (success/warning) **don't exist as tokens**. Raw `emerald`, `amber` and `slate` are used instead (`02`, `03`).
   - Type, radius, motion and z-index scales are mostly Tailwind defaults plus a handful of one-offs.
4. **Accessibility** (details in `05`):
   - **Focus indicator contrast** is too low everywhere (ring/50 ≈ 1.6:1).
   - **Destructive text** fails AA in light mode (4.31:1 on background, 3.99:1 on its tint).
   - 5 controls have **no visible focus** at all.
   - Selection state is not exposed on slot pickers and the payment toggle.
   - Close buttons are labelled **"Close" in English** on a `lang="cs"` page.
   - 50 `<Label>`s (in 17 files) are not associated with a control.
5. **Recommendation:** an **in-repo design system** (`src/design-system` or keep `src/components/ui`, documented), **not** a separate package and not an extension of an external library. There is one consumer app, the stack already matches, and the brand tokens aren't finalized yet. See `06`.
