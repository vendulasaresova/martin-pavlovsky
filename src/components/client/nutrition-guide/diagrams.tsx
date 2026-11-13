import type * as React from "react";

// Explanatory diagrams for the Průvodce výživou chapters, used from the .mdx
// via src/mdx-components.tsx. Monochrome, in the same convention as the
// plan's MacroSplitRing (nutrition-macro-ring.tsx): bílkoviny full
// foreground, sacharidy 60 %, tuky 30 %, so a macro looks the same
// everywhere. Shapes are SVG; every label is regular HTML text under or
// beside the drawing, so it stays readable when the SVG scales down on a
// phone.

const FG = "var(--foreground)";
const BORDER = "var(--border)";

function Figure({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    <figure className="mt-5 flex flex-col gap-4 rounded-card bg-card p-5 ring-1 ring-foreground/5">
      {children}
      <figcaption className="text-sm text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

function Legend({ items }: { items: { label: string; swatch: React.ReactNode }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-foreground">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2">
          {item.swatch}
          {item.label}
        </li>
      ))}
    </ul>
  );
}

function Dot({ opacity }: { opacity: number }) {
  return <span className="block size-3 shrink-0 rounded-full" style={{ background: FG, opacity }} aria-hidden />;
}

/* ---------------------------------------------------------------- *
 * Energetická bilance: příjem vs. výdej in the three cases.
 * ---------------------------------------------------------------- */

const BALANCE = [
  { title: "Přibíráš", note: "příjem > výdej", intake: 100, output: 72 },
  { title: "Hmotnost se drží", note: "příjem = výdej", intake: 86, output: 86 },
  { title: "Hubneš", note: "příjem < výdej", intake: 72, output: 100 },
];

export function SchemaEnergetickaBilance() {
  return (
    <Figure caption="Rozhoduje poměr mezi energií, kterou přijmeš z jídla a pití, a energií, kterou tělo za den vydá.">
      <div className="grid grid-cols-3 gap-3">
        {BALANCE.map((col) => (
          <div key={col.title} className="flex flex-col items-center gap-2 text-center">
            <svg viewBox="0 0 100 110" className="h-28 w-full max-w-32" role="img" aria-label={`${col.title}: ${col.note}`}>
              <line x1="4" y1="105" x2="96" y2="105" stroke={BORDER} strokeWidth="2" />
              <rect x="18" y={105 - col.intake} width="28" height={col.intake} rx="5" fill={FG} opacity="0.6" />
              <rect x="54" y={105 - col.output} width="28" height={col.output} rx="5" fill={FG} opacity="0.25" />
            </svg>
            <span className="text-h3 text-foreground">{col.title}</span>
            <span className="text-xs text-muted-foreground">{col.note}</span>
          </div>
        ))}
      </div>
      <Legend
        items={[
          { label: "Příjem", swatch: <Dot opacity={0.6} /> },
          { label: "Výdej", swatch: <Dot opacity={0.25} /> },
        ]}
      />
    </Figure>
  );
}

/* ---------------------------------------------------------------- *
 * Složení denního výdeje: one stacked bar.
 * ---------------------------------------------------------------- */

const EXPENDITURE = [
  { label: "Bazální metabolismus", share: "60–70 %", width: 62, opacity: 0.85 },
  { label: "NEAT, běžný pohyb", share: "~20 %", width: 20, opacity: 0.55 },
  { label: "Termický efekt potravy", share: "~10 %", width: 10, opacity: 0.35 },
  { label: "EAT, cvičení", share: "5–10 %", width: 8, opacity: 0.18 },
];
// Left edge of each segment in the stacked bar.
const EXPENDITURE_X = EXPENDITURE.map((_, i) =>
  EXPENDITURE.slice(0, i).reduce((sum, p) => sum + p.width, 0)
);

export function SchemaSlozeniVydeje() {
  return (
    <Figure caption="Většinu výdeje tvoří bazální metabolismus. Ovlivnit můžeš hlavně pohyb, a to i ten mimo cvičení.">
      <svg viewBox="0 0 100 12" preserveAspectRatio="none" className="h-10 w-full" role="img" aria-label="Složení denního výdeje energie">
        {EXPENDITURE.map((part, i) => (
          <rect key={part.label} x={EXPENDITURE_X[i]} y="0" width={part.width} height="12" fill={FG} opacity={part.opacity} />
        ))}
      </svg>
      <ul className="grid gap-2 text-sm sm:grid-cols-2">
        {EXPENDITURE.map((part) => (
          <li key={part.label} className="flex items-center gap-2">
            <Dot opacity={part.opacity} />
            <span className="text-foreground">{part.label}</span>
            <span className="ml-auto font-medium text-foreground tabular-nums sm:ml-0">{part.share}</span>
          </li>
        ))}
      </ul>
    </Figure>
  );
}

/* ---------------------------------------------------------------- *
 * Rychlost hubnutí: noisy daily weight around a falling trend with a
 * plateau. Deterministic "noise" so the drawing never changes.
 * ---------------------------------------------------------------- */

const DAYS = 84; // 12 weeks
function trendAt(day: number) {
  // ~0.4 kg / week down, flat between weeks 6 and 8 (days 42–56)
  const before = Math.min(day, 42) * (0.4 / 7);
  const after = Math.max(0, day - 56) * (0.4 / 7);
  return 82 - before - after;
}
const POINTS = Array.from({ length: DAYS + 1 }, (_, day) => ({
  day,
  trend: trendAt(day),
  weight: trendAt(day) + 0.55 * Math.sin(day * 1.7) + 0.35 * Math.sin(day * 0.55 + 1),
}));

export function SchemaTrendHmotnosti() {
  const W = 600;
  const H = 220;
  const pad = 12;
  const min = 76;
  const max = 83.5;
  const px = (day: number) => pad + (day / DAYS) * (W - 2 * pad);
  const py = (kg: number) => pad + ((max - kg) / (max - min)) * (H - 2 * pad);
  const path = (key: "trend" | "weight") =>
    POINTS.map((p, i) => `${i ? "L" : "M"}${px(p.day).toFixed(1)},${py(p[key]).toFixed(1)}`).join(" ");

  return (
    <Figure caption="Hmotnost den ode dne kolísá a občas se na pár týdnů zastaví. Důležitý je dlouhodobý trend, ne jednotlivé dny.">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Kolísání hmotnosti kolem klesajícího trendu se stagnací">
        {[0, 1, 2, 3].map((i) => (
          <line key={i} x1={pad} x2={W - pad} y1={pad + (i * (H - 2 * pad)) / 3} y2={pad + (i * (H - 2 * pad)) / 3} stroke={BORDER} strokeWidth="1" />
        ))}
        <rect x={px(42)} y={pad} width={px(56) - px(42)} height={H - 2 * pad} fill={FG} opacity="0.05" />
        <path d={path("weight")} fill="none" stroke={FG} strokeOpacity="0.3" strokeWidth="1.5" strokeLinejoin="round" />
        <path d={path("trend")} fill="none" stroke={FG} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <Legend
        items={[
          { label: "Dlouhodobý trend (0,25–0,5 kg týdně)", swatch: <span className="h-0.75 w-5 rounded-full bg-foreground" aria-hidden /> },
          { label: "Hmotnost den ode dne", swatch: <span className="h-px w-5 bg-foreground/40" aria-hidden /> },
          { label: "Stagnace", swatch: <span className="size-3 rounded-sm bg-foreground/10" aria-hidden /> },
        ]}
      />
    </Figure>
  );
}

/* ---------------------------------------------------------------- *
 * Snídaně: a plate split into its parts.
 * ---------------------------------------------------------------- */

const PLATE = [
  { label: "Sacharidy", hint: "pečivo, kaše, vločky", share: 0.35, opacity: 0.6 },
  { label: "Bílkoviny", hint: "jogurt, tvaroh, vejce, šunka", share: 0.3, opacity: 1 },
  { label: "Ovoce a zelenina", hint: "kus k jídlu", share: 0.25, opacity: 0.12 },
  { label: "Tuky", hint: "ořechy, semínka, avokádo", share: 0.1, opacity: 0.3 },
];

function arc(cx: number, cy: number, r: number, from: number, to: number) {
  const a0 = from * 2 * Math.PI - Math.PI / 2;
  const a1 = to * 2 * Math.PI - Math.PI / 2;
  const large = to - from > 0.5 ? 1 : 0;
  return `M${cx},${cy} L${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 ${large} 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)} Z`;
}

// Where each slice of the plate starts, as a share of the circle.
const PLATE_START = PLATE.map((_, i) => PLATE.slice(0, i).reduce((sum, p) => sum + p.share, 0));

export function SchemaTalirSnidane() {
  return (
    <Figure caption="Orientační složení vydatné snídaně. Přesné množství pro tebe najdeš ve svém plánu.">
      <div className="flex flex-col items-center gap-6 sm:flex-row">
        <svg viewBox="0 0 200 200" className="size-44 shrink-0" role="img" aria-label="Talíř se snídaní rozdělený na sacharidy, bílkoviny, ovoce a zeleninu a tuky">
          <circle cx="100" cy="100" r="96" fill="var(--card)" stroke={BORDER} strokeWidth="2" />
          {PLATE.map((part, i) => (
            <path
              key={part.label}
              d={arc(100, 100, 80, PLATE_START[i], PLATE_START[i] + part.share)}
              fill={FG}
              opacity={part.opacity}
              stroke="var(--card)"
              strokeWidth="3"
            />
          ))}
        </svg>
        <ul className="flex flex-col gap-3 text-sm">
          {PLATE.map((part) => (
            <li key={part.label} className="flex items-start gap-2.5">
              <span className="mt-1"><Dot opacity={part.opacity} /></span>
              <span className="flex flex-col">
                <span className="font-medium text-foreground">{part.label}</span>
                <span className="text-muted-foreground">{part.hint}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Figure>
  );
}

/* ---------------------------------------------------------------- *
 * Pitný režim: urine colour scale. The one place with real colour —
 * a pale-to-amber scale only makes sense in yellows.
 * ---------------------------------------------------------------- */

const URINE = ["#f7f3d8", "#f3e7a6", "#ecd36b", "#dcb43c", "#c08a1e"];

export function SchemaBarvaMoci() {
  return (
    <Figure caption="Barva moči je jednoduchý ukazatel. Čím světlejší, tím líp. Tmavší barva znamená, že piješ málo.">
      <svg viewBox="0 0 500 60" className="h-auto w-full" role="img" aria-label="Stupnice barvy moči od světlé po tmavě jantarovou">
        {URINE.map((color, i) => (
          <rect key={color} x={i * 100 + 4} y="4" width="92" height="52" rx="10" fill={color} stroke={BORDER} strokeWidth="1" />
        ))}
      </svg>
      <div className="flex justify-between gap-4 text-sm">
        <span className="font-medium text-foreground">Dost tekutin</span>
        <span className="text-right font-medium text-foreground">Pij víc</span>
      </div>
    </Figure>
  );
}
