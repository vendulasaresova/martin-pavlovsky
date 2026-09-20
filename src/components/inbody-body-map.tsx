import { differenceInYears } from "date-fns";

import { Card, CardContent } from "@/components/ui/card";
import type { ClientInbodyMeasurement } from "@/lib/db/queries/inbody";
import {
  buildRadarMeasurements,
  formatInbodyAxisValue,
  getInbodyAxisDomains,
  inbodyAxisFraction,
  RADAR_AXES,
} from "@/lib/inbody-radar-axes";

// Simple geometric primitives (round-capped capsule limbs + a rounded torso)
// rather than hand-drawn anatomy — an early hand-bezier'd silhouette looked
// lumpy and stiff (arms/legs read as disconnected noodles). Capsules render
// cleanly by construction at any thickness, which matters here since limb
// stroke-width is itself one of the data-driven channels below.
//
// Every metric is encoded as a *size*, never as opacity/tint — an earlier
// version faded the whole figure toward gray to show body-fat%, which just
// read as "washed out" rather than deliberate. Solid black throughout reads
// cleaner and matches the rest of the InBody UI's confident, fully-opaque
// strokes (the radar chart's polygon, the score gauge's ring).
const HEAD = { cx: 50, cy: 16, r: 12 };
const TORSO_Y = 27;
const TORSO_HEIGHT = 60;
const BELLY = { cx: 50, cy: 70 };
const LEFT_ARM = { x1: 36, y1: 36, x2: 20, y2: 94 };
const RIGHT_ARM = { x1: 64, y1: 36, x2: 80, y2: 94 };
const LEFT_LEG = { x1: 40, y1: 85, x2: 30, y2: 182 };
const RIGHT_LEG = { x1: 60, y1: 85, x2: 70, y2: 182 };

function axisFractionFor(
  key: string,
  latest: ReturnType<typeof buildRadarMeasurements>[number],
  domains: ReturnType<typeof getInbodyAxisDomains>
) {
  const index = RADAR_AXES.findIndex((axis) => axis.key === key);
  return inbodyAxisFraction(latest[RADAR_AXES[index].key] as number, domains[index]);
}

function EmptyBodyMap() {
  return (
    <Card elevated className="h-full [--card-spacing:--spacing(8)]">
      <CardContent className="flex h-full items-center justify-center text-sm text-muted-foreground">
        Zatím žádná data.
      </CardContent>
    </Card>
  );
}

// A glanceable, solid-black body-shaped read on three whole-body InBody
// numbers — not a true per-limb segmental map (this app doesn't collect
// that), but not purely decorative either: each region's size maps to a
// real, honestly-whole-body-scoped number. Reuses the exact same
// domain/fraction system the radar chart already uses (inbody-radar-axes.ts)
// rather than inventing a new color/intensity scheme, and — like the radar
// chart and score gauge — never varies color/hue or opacity, only size.
export function InbodyBodyMap({
  measurements,
  sex = null,
  birthDate = null,
}: {
  measurements: ClientInbodyMeasurement[];
  sex?: string | null;
  birthDate?: string | null;
}) {
  const data = buildRadarMeasurements(measurements);
  if (data.length === 0) return <EmptyBodyMap />;

  const latest = data[data.length - 1];
  const age = birthDate ? differenceInYears(new Date(), new Date(birthDate)) : null;
  const domains = getInbodyAxisDomains(sex, age, data);

  const muscleFraction = axisFractionFor("smmPercent", latest, domains);
  const fatFraction = axisFractionFor("bodyFatPercent", latest, domains);
  const visceralFraction = axisFractionFor("visceralFatLevel", latest, domains);

  // Muscle% drives limb thickness — literally "how buff the limbs are"
  // reads more intuitively than an abstract outline weight.
  const limbStrokeWidth = 9 + 7 * muscleFraction;
  // Fat% drives torso width, centered on the same midline regardless of
  // size — a wider silhouette at a higher reading, a slimmer one at a lower
  // one.
  const torsoWidth = 26 + 14 * fatFraction;
  const torsoX = 50 - torsoWidth / 2;
  // Visceral fat drives the size of a light "core" patch cut into the
  // belly, in the card's own background color rather than a translucent
  // black — stays crisp against the solid-black torso at any card theme.
  // Capped to the current (fat%-driven) torso's own half-width, minus a
  // small margin, so it can never poke out past a narrow torso's edges.
  const bellyRadius = Math.min(5 + 9 * visceralFraction, torsoWidth / 2 - 2);

  return (
    <Card elevated className="h-full [--card-spacing:--spacing(8)]">
      <CardContent className="flex h-full flex-col items-center justify-center gap-3 text-center">
        <svg
          viewBox="0 0 100 200"
          className="w-full max-w-[96px]"
          role="img"
          aria-label={`Tělesné složení podle poslední InBody analýzy: svaly ${formatInbodyAxisValue(latest.smmPercent, "%")}, tuk ${formatInbodyAxisValue(latest.bodyFatPercent, "%")}, viscerální tuk ${formatInbodyAxisValue(latest.visceralFatLevel, "")}`}
        >
          <g fill="var(--foreground)" stroke="var(--foreground)">
            <line
              x1={LEFT_ARM.x1}
              y1={LEFT_ARM.y1}
              x2={LEFT_ARM.x2}
              y2={LEFT_ARM.y2}
              strokeWidth={limbStrokeWidth}
              strokeLinecap="round"
            />
            <line
              x1={RIGHT_ARM.x1}
              y1={RIGHT_ARM.y1}
              x2={RIGHT_ARM.x2}
              y2={RIGHT_ARM.y2}
              strokeWidth={limbStrokeWidth}
              strokeLinecap="round"
            />
            <line
              x1={LEFT_LEG.x1}
              y1={LEFT_LEG.y1}
              x2={LEFT_LEG.x2}
              y2={LEFT_LEG.y2}
              strokeWidth={limbStrokeWidth}
              strokeLinecap="round"
            />
            <line
              x1={RIGHT_LEG.x1}
              y1={RIGHT_LEG.y1}
              x2={RIGHT_LEG.x2}
              y2={RIGHT_LEG.y2}
              strokeWidth={limbStrokeWidth}
              strokeLinecap="round"
            />
            <rect x={torsoX} y={TORSO_Y} width={torsoWidth} height={TORSO_HEIGHT} rx={17} stroke="none" />
            <circle cx={HEAD.cx} cy={HEAD.cy} r={HEAD.r} stroke="none" />
          </g>
          {/* Belly patch — visceral fat — drawn after so it layers visibly
              on top of the torso. */}
          <circle cx={BELLY.cx} cy={BELLY.cy} r={bellyRadius} fill="var(--card)" />
        </svg>
        <span className="text-sm font-medium text-foreground">Postava</span>
        <div className="flex flex-col gap-0.5 text-xs text-muted-foreground">
          <span>
            Svaly{" "}
            <span className="font-medium text-foreground">
              {formatInbodyAxisValue(latest.smmPercent, "%")}
            </span>
          </span>
          <span>
            Tuk{" "}
            <span className="font-medium text-foreground">
              {formatInbodyAxisValue(latest.bodyFatPercent, "%")}
            </span>
          </span>
          <span>
            Visc. tuk{" "}
            <span className="font-medium text-foreground">
              {formatInbodyAxisValue(latest.visceralFatLevel, "")}
            </span>
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
