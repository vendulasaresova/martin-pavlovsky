import type { Meta, StoryObj } from "@storybook/nextjs-vite";

// Values live in tokens/colors.css; this page only reads them, so it can't drift.
const INK = ["0", "50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"];

const SEMANTIC: { title: string; note?: string; tokens: string[] }[] = [
  { title: "Plochy", tokens: ["background", "foreground", "card", "popover", "inverse", "inverse-foreground"] },
  {
    title: "Akce",
    tokens: ["primary", "primary-foreground", "secondary", "muted", "muted-foreground", "chip"],
  },
  { title: "Vybráno", note: "Čipy, přepínače, časové sloty.", tokens: ["selected", "selected-foreground"] },
  {
    title: "Značka",
    note: "Červená se používá výjimečně a záměrně, nikdy jako výchozí barva.",
    tokens: ["brand", "brand-foreground"],
  },
  { title: "Stavy", tokens: ["destructive", "success", "warning"] },
  { title: "Okraje a fokus", tokens: ["border", "input", "ring"] },
  { title: "Grafy", tokens: ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"] },
  {
    title: "Zastaralé",
    note: "wine: mimo klientskou zónu černá, v ní červená. Při migraci se nahradí za brand nebo neutrální token.",
    tokens: ["wine", "wine-foreground"],
  },
];

function Swatch({ token }: { token: string }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="h-14 rounded-xl ring-1 ring-foreground/10" style={{ background: `var(--${token})` }} />
      <code className="text-xs text-muted-foreground">--{token}</code>
    </div>
  );
}

function Primitives() {
  return (
    <div className="flex flex-col gap-3">
      <p className="max-w-xl text-sm text-muted-foreground">
        Jedna neutrální škála místo zhruba 37 téměř stejných šedých. Komponenty ji nepoužívají přímo,
        jen přes sémantické tokeny.
      </p>
      <div className="grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-12">
        {INK.map((step) => (
          <Swatch key={step} token={`ink-${step}`} />
        ))}
      </div>
    </div>
  );
}

function Semantic() {
  return (
    <div className="flex flex-col gap-8">
      {SEMANTIC.map((group) => (
        <section key={group.title} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-medium tracking-tight">{group.title}</h2>
            {group.note && <p className="text-sm text-muted-foreground">{group.note}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {group.tokens.map((token) => (
              <Swatch key={token} token={token} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

const meta = {
  title: "Tokeny/Barvy",
  tags: ["!autodocs"],
} satisfies Meta;

export default meta;

export const Škála: StoryObj = { render: () => <Primitives /> };
export const Sémantické: StoryObj = { render: () => <Semantic /> };
