import type { MDXComponents } from "mdx/types";

import {
  SchemaBarvaMoci,
  SchemaEnergetickaBilance,
  SchemaSlozeniVydeje,
  SchemaTalirSnidane,
  SchemaTrendHmotnosti,
} from "@/components/client/nutrition-guide/diagrams";
import { Cislo, Karta, Karty, Porovnani, Tipy, VKostce, Zaver } from "@/components/client/nutrition-guide/guide-blocks";

// Required by @next/mdx in the App Router (see the Next MDX guide). Styles
// every element of the Průvodce výživou chapters (src/content/vyziva) — the
// only .mdx the app renders — with the design system's type scale, plus the
// guide's own blocks so a chapter can use them without importing.
const components: MDXComponents = {
  // Each section starts with a hairline, so the full-width page reads as
  // distinct blocks rather than one long run of text.
  h2: (props) => (
    <h2 className="mt-10 border-t border-border pt-8 text-h2 text-foreground first:mt-0 first:border-0 first:pt-0" {...props} />
  ),
  h3: (props) => <h3 className="mt-6 text-h3 text-foreground" {...props} />,
  p: (props) => <p className="mt-3 text-[15px] leading-relaxed text-foreground/85" {...props} />,
  ul: (props) => <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 text-[15px] leading-relaxed text-foreground/85 marker:text-muted-foreground" {...props} />,
  ol: (props) => <ol className="mt-3 flex list-decimal flex-col gap-1.5 pl-5 text-[15px] leading-relaxed text-foreground/85 marker:text-muted-foreground" {...props} />,
  strong: (props) => <strong className="font-medium text-foreground" {...props} />,
  table: (props) => (
    <div className="mt-4 overflow-x-auto rounded-card border border-border">
      <table className="w-full text-sm" {...props} />
    </div>
  ),
  th: (props) => <th className="border-b border-border bg-muted px-3 py-2 text-left font-medium text-foreground" {...props} />,
  td: (props) => <td className="border-b border-border px-3 py-2 align-top text-foreground/85 tabular-nums" {...props} />,
  VKostce,
  Tipy,
  Cislo,
  Porovnani,
  Karty,
  Karta,
  Zaver,
  SchemaEnergetickaBilance,
  SchemaSlozeniVydeje,
  SchemaTrendHmotnosti,
  SchemaTalirSnidane,
  SchemaBarvaMoci,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
