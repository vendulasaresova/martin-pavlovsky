<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Design system

UI is built from the design system in `src/design-system/` (catalog and decisions: `npm run storybook` → Katalog, source `src/design-system/docs/katalog.mdx`).

- **Levels:** `tokens/` (colors, type roles), `atoms/`, `molecules/`, `organisms/`, `layout/`. Import by path, e.g. `@/design-system/atoms/button`. Screen-specific components stay in `src/components/{admin,client,site}` and only compose the design system.
- **One chosen component per job.** Before writing markup, look in the catalog. A pattern that shows up a second time becomes a design-system component; a variant needs a real reason (dense admin, dark band), not a one-off look.
- **Tokens only:** semantic colors (`bg-primary`, `text-muted-foreground`, `bg-success`, `bg-selected`, `text-brand`), type roles for every heading (`text-display`, `text-headline`, `text-h1`…`text-h4`; they carry the Bricolage Grotesque heading font, never hand-set `text-3xl font-medium`). No hex, no Tailwind palette colors (`emerald-600`), no `dark:` (light only). The brand red (`brand`) is used rarely and on purpose, never as a default.
- **Forms:** every control inside `Field` (or `Fieldset` for a group); submit with `SubmitButton`. Choices from a small set: `ToggleGroup`. In a `Sheet`, actions go in `SheetFooter`, always at the bottom; a form spans body + footer via `SheetForm`.
- **Accessibility:** `IconButton` needs a Czech `aria-label`; status is color + icon + text (`StatusBadge`, `Alert`); errors use `Alert` (announced).
- **Adding a shadcn component:** `npx shadcn add <name>` lands it in `src/design-system/atoms`; move it to its level, keep shadcn's API, add a story.
- **Every component has a story** in Storybook (Czech, light theme; all zones share one token set).

