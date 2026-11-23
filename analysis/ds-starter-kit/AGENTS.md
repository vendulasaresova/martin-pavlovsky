## Design system

UI in this app is built from a small design system: shadcn atoms (style `base-nova`, Base UI) in
`src/components/ui`, our own molecules in `src/components/molecules`, tokens in
`src/app/globals.css` (from `styles/brand.css`).

1. **Compose, don't copy.** Before writing markup, check `components/ui` and `components/molecules`.
   A pattern that appears a second time becomes a molecule.
2. **Tokens only.** `bg-primary`, `text-muted-foreground`, `bg-success`, `bg-selected`, `rounded-card`,
   `text-h2`. No hex, no `rgb()`, no Tailwind palette colors (`emerald-600`, `slate-700`), no `dark:`
   color overrides. Need a new color: add a token in `brand.css`, then use it.
3. **Atoms keep shadcn's API.** Same exports, props, variants and `data-slot` attributes as the
   shadcn docs; restyle them, extend only additively (Badge `success` / `warning`, Button `loading`).
   Never rename or remove a shadcn prop or part.
4. **Add shadcn components** with `shadcn add <name>`, answer **no** to overwrites. Existing atoms
   are customized.
5. **Molecules** use `forwardRef`, pass other attributes to the root with `...props`, export an
   `XProps` type, have JSDoc on the main export, and name state like Radix/Base UI:
   `value` / `defaultValue` / `onValueChange`, `open` / `defaultOpen` / `onOpenChange`, via
   `useControllableState` (`src/hooks`). Callbacks get ids, not objects. Start from
   `components/molecules/_template.tsx`.
6. **Accessibility is WCAG 2.1 AA.** Icon-only buttons need a Czech `aria-label`. Every control has
   a label tied to it (`htmlFor` / `id`). Status is color + icon + text. Selected state is exposed
   (`aria-pressed`, radio or tab semantics). Errors use `role="alert"`. Focus ring stays visible.
7. **Motion** respects `prefers-reduced-motion`; no endless animation.
8. **Catalog:** every component has a section on `/style-guide` (light, dark, all variants).
