# Design-system starter kit

Conventions and small building blocks taken from a design-system boilerplate (React + Tailwind v4 +
shadcn/ui), adapted for a Next.js app on shadcn **`base-nova`** (Base UI primitives, not Radix).
Nothing here is a dependency; copy the files you need into the app.

## What's in it

| Path | Use |
|---|---|
| `AGENTS.md` | "Design system" section; paste into the app's `AGENTS.md` / `CLAUDE.md` |
| `styles/brand.css` | token layers: ink scale, status, selected, brand, type, radius, `.dark`, `.client-theme` |
| `lib/utils.ts` | `cn()` with tailwind-merge taught the custom `text-*` / `h-control` tokens |
| `lib/a11y.ts` | `AccessibleName` types: a missing `aria-label` becomes a type error |
| `lib/format.ts`, `lib/initials.ts` (+ tests) | number/date formatting, initials |
| `hooks/use-controllable-state.ts` | controlled/uncontrolled state for molecules |
| `hooks/use-hotkey.ts`, `use-mobile.tsx` | keyboard shortcut, one breakpoint hook |
| `components/molecules/` | `StatusBadge`, `IconTile`, `_template.tsx` (start of every new molecule) |

## Apply it: steps 0–2

**Step 0: foundation (no visual change).**
1. Create `src/components/molecules/`; copy `lib/`, `hooks/`, molecules. Install `clsx`,
   `tailwind-merge`, `class-variance-authority` if missing. `lib/utils.ts` replaces the app's
   `cn` (keep the path `@/lib/utils`).
2. Append `AGENTS.md` to the app's agent instructions.
3. Add a `/style-guide` section per molecule.

**Step 1: tokens.**
1. In `globals.css`, replace the `:root`, `.dark`, `.client-theme` color blocks with
   `styles/brand.css`; merge its `@theme inline` entries into the existing block (keep shadcn's
   `--color-*` lines, the `--radius-*` multiples and the `@layer base`).
2. Keep `--wine` as an alias (done in the file) until its call sites move to `brand`.
3. Two intended visual changes (marked `FIX`): `--destructive` darker (AA), `--ring` at 100 %.
   Replace `outline-ring/50` → `outline-ring` in `@layer base`, and `ring-ring/50` → `ring-ring`
   in `components/ui/*` (`grep -rn 'ring-ring/50' src`).
4. Add the `brand.css` `prefers-reduced-motion` rule and drop the infinite `animate-ping` /
   `service-nudge` on non-essential decoration (`motion-safe:`).

**Step 2: replace raw colors.** `grep -rnE '(emerald|amber|slate)-[0-9]|#[0-9a-fA-F]{3,6}\b' src`

| Now | Becomes |
|---|---|
| `text-emerald-600`, `dark:text-emerald-400`, `bg-emerald-500` | `text-success`, `bg-success` |
| `text-amber-600`, `bg-amber-500` | `text-warning`, `bg-warning` |
| `bg-slate-700`, `bg-slate-600`, `border-slate-*` (selected chip, Badge `slate`) | `bg-selected text-selected-foreground` |
| `bg-destructive/10` | `bg-destructive-muted` |
| `bg-[#f0f3f7]` | `bg-background` |
| `text-[10px]` / `text-[11px]` | `text-micro` |
| `tracking-[0.12em]` / `[0.14em]` | `tracking-eyebrow` |

`StatusBadge` needs Badge variants `success` and `warning` (and `destructive`, `secondary`). Add
them to the app's `badge.tsx`:
`success: "bg-success-muted text-success"`, `warning: "bg-warning-muted text-warning"`.

## Deliberately not taken over

- **Radix atoms and `lib/slot.ts` (`withSlot`).** Base UI parts get `data-slot` from the shadcn
  `base-nova` source already. Don't copy atoms from a Radix kit.
- **Package tooling** (tsup, `check-api`, `build-docs`, `check:shadcn`, Storybook, a11y test runner).
  An app has no published API; `/style-guide` is the catalog. Add `eslint-plugin-jsx-a11y` and a
  Playwright + axe pass later if wanted.
- **Locale.** `lib/format.ts` formats as `en-US` (`LOCALE` constant) and its tests assume that; for a Czech app change the constant to `cs-CZ` and update the expected strings in `format.test.ts`.
- **`StatusView`** (needs `Empty` and `Spinner` atoms). Add them with `shadcn add empty spinner`
  first if you want it.

## Open design decisions (marked `OPEN` in `brand.css`)

Brand color for the whole product or one zone · heading weight (medium vs semibold) · darker input
borders for WCAG 1.4.11 · explicit density instead of per-call `Button size` · neutral
`muted-foreground` step (0.45 vs 0.5).
