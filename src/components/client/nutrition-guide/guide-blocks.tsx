import type * as React from "react";
import { Flag, Lightbulb, ListChecks } from "lucide-react";

// Building blocks for the Průvodce výživou chapters (src/content/vyziva/*.mdx),
// registered in src/mdx-components.tsx so a chapter can just write <VKostce>…
// Kept plain server components — the chapters are static text.

// The markdown list inside Tipy is laid out as a grid of tiles
// instead of bullets — the guide runs full page width, where one long
// bulleted column would read as a wall of text. Overrides the ul/li styles
// from mdx-components.tsx (descendant selectors win on specificity).
const TILE_LIST =
  "[&_ul]:mt-0 [&_ul]:grid [&_ul]:list-none [&_ul]:gap-2 [&_ul]:pl-0 [&_li]:rounded-xl [&_li]:px-4 [&_li]:py-3 [&_li]:text-sm [&_li]:leading-snug";

/** The 3–4 things to remember from a chapter, at its top. Children: a markdown list. */
export function VKostce({ children }: { children: React.ReactNode }) {
  return (
    <aside className="not-first:mt-6 rounded-card bg-muted px-5 py-4 [&_ul]:my-0 [&_ul]:gap-1">
      <p className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
        <ListChecks className="size-4" strokeWidth={1.75} aria-hidden />V kostce
      </p>
      {children}
    </aside>
  );
}

/** Practical tips, as a box of tiles. Children: a markdown list. */
export function Tipy({ title = "Tipy", children }: { title?: string; children: React.ReactNode }) {
  return (
    <aside
      className={`mt-8 rounded-card bg-muted p-4 sm:p-5 ${TILE_LIST} sm:[&_ul]:grid-cols-2 lg:[&_ul]:grid-cols-3 [&_li]:bg-card`}
    >
      <p className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
        <Lightbulb className="size-4" strokeWidth={1.75} aria-hidden />
        {title}
      </p>
      {children}
    </aside>
  );
}

/**
 * Parallel subtopics side by side (the parts of daily energy expenditure,
 * cooking methods…): <Karty><Karta title="…">markdown</Karta>…</Karty>.
 * Two columns from sm, three with `cols={3}` on a wide screen.
 */
export function Karty({ cols = 2, children }: { cols?: 2 | 3; children: React.ReactNode }) {
  return (
    <div className={`mt-4 grid gap-3 sm:grid-cols-2 ${cols === 3 ? "lg:grid-cols-3" : ""}`}>
      {children}
    </div>
  );
}

export function Karta({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-card bg-card p-5 ring-1 ring-foreground/5 [&>p:first-of-type]:mt-2 [&_p]:text-sm">
      <h3 className="text-h3 text-foreground">{title}</h3>
      {children}
    </section>
  );
}

/**
 * A chapter's closing thought — the same gray box as VKostce, so the
 * chapter opens and closes alike and the ending doesn't blend in with the
 * white cards of the sections above.
 */
export function Zaver({ children }: { children: React.ReactNode }) {
  return (
    <aside className="mt-10 rounded-card bg-muted px-5 py-4 [&>p:nth-of-type(2)]:mt-2 [&_strong]:bg-transparent [&_strong]:px-0">
      <p className="flex items-center gap-2 text-sm font-medium text-foreground">
        <Flag className="size-4" strokeWidth={1.75} aria-hidden />
        Na závěr
      </p>
      {children}
    </aside>
  );
}

/** A figure worth remembering, highlighted inline: <Cislo>0,25–0,5 kg týdně</Cislo>. */
export function Cislo({ children }: { children: React.ReactNode }) {
  return (
    <strong className="rounded-md bg-muted px-1.5 py-0.5 font-medium whitespace-nowrap text-foreground tabular-nums">
      {children}
    </strong>
  );
}

/**
 * "How much is it in food" comparison rows (the alcohol infographic):
 * <Porovnani rows={[{ label, amount, kcal, equals }]} />.
 */
export function Porovnani({
  rows,
}: {
  rows: { label: string; amount: string; kcal: string; equals: string }[];
}) {
  return (
    <div className="mt-4 flex flex-col divide-y divide-border rounded-card border border-border">
      {rows.map((row) => (
        <div key={row.label} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-4">
          <div className="flex flex-col sm:w-2/5">
            <span className="text-sm font-medium text-foreground">{row.label}</span>
            <span className="text-xs text-muted-foreground">{row.amount}</span>
          </div>
          <span className="text-sm font-medium whitespace-nowrap text-foreground tabular-nums sm:w-28">
            {row.kcal}
          </span>
          <span className="text-sm text-muted-foreground">= {row.equals}</span>
        </div>
      ))}
    </div>
  );
}
