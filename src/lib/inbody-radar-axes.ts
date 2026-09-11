import type { ClientInbodyMeasurement } from "@/lib/db/queries/inbody";

// Shared between InbodyRadarChart (the chart shape) and the Měření page's
// plain-text legend (the same 6 axes spelled out as numbers) — kept in a
// plain module rather than exported from inbody-radar-chart.tsx itself:
// that file is "use client", and Next's RSC boundary turns *every* export
// of a client file into a client-reference stub when imported from a
// Server Component, not just the component — a Server Component doing
// `RADAR_AXES.map(...)` on that stub fails at runtime ("not a function"),
// even though it type-checks fine.

// A measurement plus the two derived fields the radar chart needs: muscle
// and water as % of body weight — the same figure InBody itself reports
// (its raw report is in kg/l, but that number alone means nothing across
// different body sizes; % of weight is what's actually comparable and
// recognizable, exactly like body-fat-% already is).
export type RadarMeasurement = ClientInbodyMeasurement & {
  smmPercent: number;
  waterPercent: number;
};

export function buildRadarMeasurements(
  measurements: ClientInbodyMeasurement[]
): RadarMeasurement[] {
  return measurements.map((m) => ({
    ...m,
    smmPercent: (m.smmKg / m.weightKg) * 100,
    waterPercent: (m.totalBodyWaterL / m.weightKg) * 100,
  }));
}

type RadarAxis = {
  key: keyof RadarMeasurement;
  label: string;
  unit: string;
};

// All six axes on a fixed, published (or well-established consumer-fitness)
// scale — the shape means the same thing for every client, not just
// "bigger/smaller than their own past self". See getInbodyAxisDomains for
// each axis's actual domain/healthy band.
export const RADAR_AXES: readonly RadarAxis[] = [
  { key: "smmPercent", label: "Svaly", unit: "%" },
  { key: "bodyFatPercent", label: "Tuk", unit: "%" },
  { key: "visceralFatLevel", label: "Visc. tuk", unit: "" },
  { key: "bmi", label: "BMI", unit: "" },
  { key: "waterPercent", label: "Voda", unit: "%" },
  { key: "inbodyScore", label: "Skóre", unit: "" },
] as const;

export function formatInbodyAxisValue(value: number, unit: string) {
  const n = value.toLocaleString("cs-CZ", { maximumFractionDigits: 1 });
  return unit ? `${n} ${unit}` : n;
}

export type AxisDomain = {
  min: number;
  max: number;
  // The commonly-cited "normal" sub-range within [min, max], if this axis
  // has one. Absent for score (higher is simply always better — no
  // published pass/fail band) and for the sex-specific bands below when the
  // client's sex isn't on file.
  healthyMin?: number;
  healthyMax?: number;
  // The single "target" point within the healthy band — the middle of the
  // chart's three rings (see inbodyAxisFraction) is anchored here, the
  // inner and outer of those three rings at healthyMin/healthyMax. Defaults
  // to the band's midpoint where no more specific target is published.
  ideal?: number;
};

// Trainer-supplied ring anchors: min (center) → healthyMin (inner ring) →
// ideal (middle ring) → healthyMax (outer ring).
type RingAnchors = { min: number; healthyMin: number; ideal: number; healthyMax: number };

function midpoint(min: number, max: number) {
  return (min + max) / 2;
}

// The trainer's own skeletal-muscle-mass (% of body weight) reference,
// collapsed from an age-bracketed table (18–35/36–55/56–75, each split into
// málo/norma/fit) down to one set of ring anchors per sex — not varied per
// age bracket. This drives where a client's own reading plots on the
// spoke; the separately-published recommended range shown as tick marks
// (see getRecommendedRanges below) is a distinct, more specific number and
// deliberately doesn't have to line up with these ring anchors.
const MUSCLE_RINGS: Record<"muž" | "žena", RingAnchors> = {
  muž: { min: 25, healthyMin: 35, ideal: 42, healthyMax: 55 },
  žena: { min: 20, healthyMin: 25, ideal: 30, healthyMax: 40 },
};

// Total body water (% of body weight) — from the trainer's own reference
// table (Nedostatečně / Průměr–Norma / Optimální, roughly <50/50–65/>65 for
// men and <45/45–60/>60 for women), collapsed to one set of ring anchors
// per sex the same way as MUSCLE_RINGS above.
const WATER_RINGS: Record<"muž" | "žena", RingAnchors> = {
  muž: { min: 40, healthyMin: 50, ideal: 60, healthyMax: 75 },
  žena: { min: 35, healthyMin: 45, ideal: 57, healthyMax: 70 },
};

// The trainer's own target — the chart's middle ring. Body-fat-% has no
// separate "acceptable range" band on top of this: the inner/outer rings
// are just the axis's own physiological floor/ceiling (5%/55%, see
// getInbodyAxisDomains), so the full ring set is min → ideal → max, not
// min → healthyMin → ideal → healthyMax → max like the other sex-specific
// axes.
const BODY_FAT_IDEAL: Record<"muž" | "žena", number> = {
  žena: 25,
  muž: 15,
};

// Sex known -> the full 4-point ring domain; sex unknown -> just the plain
// fallback [min, max] with no band, same as any other axis without a
// published target.
function ringDomain(
  sex: string | null,
  rings: Record<"muž" | "žena", RingAnchors>,
  fallback: { min: number; max: number }
): AxisDomain {
  if (sex !== "muž" && sex !== "žena") return fallback;
  const r = rings[sex];
  return { min: r.min, max: r.healthyMax, healthyMin: r.healthyMin, healthyMax: r.healthyMax, ideal: r.ideal };
}

// Per-axis scale: fixed reference domains, sex-specific where the "normal"
// range differs by sex (Tuk, Svaly, Voda), age-specific for Visc. tuk.
// `sex`/`age` (from the client's anamnesis) pick those bands; pass null
// when unknown — the axis still plots on its fixed scale, just without a
// highlighted band/target. This is *only* where a client's own reading
// plots on the spoke — the separately-published recommended range shown as
// tick marks in the enlarged view comes from getRecommendedRanges below,
// on its own numbers, not these.
export function getInbodyAxisDomains(
  sex: string | null,
  age: number | null,
  measurements: RadarMeasurement[]
): AxisDomain[] {
  return RADAR_AXES.map((axis) => {
    switch (axis.key) {
      case "smmPercent":
        return ringDomain(sex, MUSCLE_RINGS, { min: 10, max: 55 });
      case "waterPercent":
        return ringDomain(sex, WATER_RINGS, { min: 30, max: 75 });
      case "bmi": {
        // Outer ring stretches past 35 for a client whose real BMI is
        // higher, so it never compresses two different high readings onto
        // the same clamped point (same gap this closed for Tuk) — but only
        // stretches, never shrinks: 35 is still the ceiling for anyone
        // under it. Everything else (floor, inner ring, ideal) stays put.
        const maxBmi = Math.max(35, ...measurements.map((m) => m.bmi));
        return { min: 5, max: maxBmi, healthyMin: 18, healthyMax: maxBmi, ideal: 23 };
      }
      case "visceralFatLevel": {
        // Trainer's own rule of thumb, not InBody's published scale: the
        // optimum tracks age/10 (an older client "should" run a bit higher
        // than a younger one). Same fix as BMI above: the outer ring
        // stretches past 12 for a client whose real reading is higher, so
        // two different high readings (13 vs. 20, say) don't both just
        // clamp to the same point — but only stretches, never shrinks: 12
        // is still the ceiling for anyone under it. Floor stays at 1, the
        // device's own minimum reading.
        const maxVisc = Math.max(12, ...measurements.map((m) => m.visceralFatLevel));
        return {
          min: 1,
          max: maxVisc,
          healthyMin: 1,
          healthyMax: maxVisc,
          ideal: age !== null ? age / 10 : midpoint(1, 12),
        };
      }
      case "inbodyScore":
        return { min: 0, max: 100, healthyMin: 50, healthyMax: 100, ideal: 75 };
      case "bodyFatPercent": {
        // Inner ring = min (5%, the floor — less should never happen),
        // outer ring = max (55%, the ceiling — more should never happen),
        // middle ring = the trainer's own target. No separate acceptable
        // band on top of that, unlike the other sex-specific axes.
        const ideal = sex === "muž" || sex === "žena" ? BODY_FAT_IDEAL[sex] : undefined;
        return {
          min: 5,
          max: 55,
          healthyMin: ideal !== undefined ? 5 : undefined,
          healthyMax: ideal !== undefined ? 55 : undefined,
          ideal,
        };
      }
      default:
        // Unreachable — RADAR_AXES only ever uses the six keys above; this
        // satisfies TS, which sees the broader `keyof RadarMeasurement`.
        return { min: 0, max: 0 };
    }
  });
}

// The trainer's actually-published recommended range per axis — shown as
// tick marks on the enlarged chart's spokes (see RadarSvg) and spelled out
// in the explanation panel next to it. Deliberately separate from
// AxisDomain/getInbodyAxisDomains above: that one only exists to decide
// where a client's *own* reading sits on the spoke (its ring anchors are
// tuned for a readable shape, not necessarily the exact published
// thresholds), so a tick mark's position is computed by feeding this
// range's numbers through that *same* per-axis domain — wherever they
// happen to land, not forced onto one of the three background rings.
// `max: null` means open-ended (more is simply better past `min`, no
// published ceiling) — only the lower tick is drawn. `null` altogether
// (inbodyScore) means no recommended range exists at all — no ticks, no
// "Doporučeno" line.
export type RecommendedRange = { min: number; max: number | null; ideal?: number };

const MUSCLE_RECOMMENDED: Record<"muž" | "žena", RecommendedRange> = {
  muž: { min: 44, max: null },
  žena: { min: 33, max: null },
};

const BODY_FAT_RECOMMENDED: Record<"muž" | "žena", RecommendedRange> = {
  muž: { min: 10, max: 20 },
  žena: { min: 20, max: 30 },
};

const WATER_RECOMMENDED: Record<"muž" | "žena", RecommendedRange> = {
  muž: { min: 60, max: 65 },
  žena: { min: 50, max: 55 },
};

export function getRecommendedRanges(
  sex: string | null,
  age: number | null
): (RecommendedRange | null)[] {
  const sexed = <T>(ranges: Record<"muž" | "žena", T>): T | null =>
    sex === "muž" || sex === "žena" ? ranges[sex] : null;

  return RADAR_AXES.map((axis) => {
    switch (axis.key) {
      case "smmPercent":
        return sexed(MUSCLE_RECOMMENDED);
      case "bodyFatPercent":
        return sexed(BODY_FAT_RECOMMENDED);
      case "waterPercent":
        return sexed(WATER_RECOMMENDED);
      case "bmi":
        return { min: 18.5, max: 24.9, ideal: 23 };
      case "visceralFatLevel": {
        // Upper bound is 2× the ideal itself (age/10), not a fixed 12 —
        // an older client's "acceptable ceiling" rises right along with
        // their age-adjusted target, same reasoning as the ideal.
        const ideal = age !== null ? age / 10 : midpoint(1, 12);
        return { min: 1, max: ideal * 2, ideal };
      }
      case "inbodyScore":
        // No recommended range — higher is simply always better.
        return null;
      default:
        return null;
    }
  });
}

function clampedFraction(value: number, from: number, to: number) {
  const span = to - from;
  // A zero-width segment (e.g. visceralFatLevel's min === healthyMin, both
  // the device's floor of 1) has nothing to interpolate — it's already
  // fully traversed, so its end (which is where the next segment picks up)
  // is the only sensible answer, not its start.
  if (span === 0) return 1;
  return Math.min(1, Math.max(0, (value - from) / span));
}

// Maps a value to a 0–1 fraction of the spoke. Axes with a published
// healthy band (see AxisDomain) get a 3-ring mapping instead of one plain
// min–max line: the inner ring (1/3) sits at healthyMin, the middle ring
// (2/3) at the ideal target, the outer ring (3/3) at healthyMax — so the
// chart's three background rings directly read as "low bound / target /
// high bound", and a value beyond either bound simply clamps to that
// ring rather than running off toward a fourth, nonexistent one. Axes with
// no band (inbodyScore, or any sex-specific one when sex is unknown) keep
// the plain linear mapping across the full [min, max] domain.
export function inbodyAxisFraction(value: number, domain: AxisDomain) {
  const { min, max, healthyMin, healthyMax, ideal } = domain;
  if (healthyMin === undefined || healthyMax === undefined || ideal === undefined) {
    return clampedFraction(value, min, max);
  }
  if (value <= healthyMin) return (1 / 3) * clampedFraction(value, min, healthyMin);
  if (value <= ideal) return 1 / 3 + (1 / 3) * clampedFraction(value, healthyMin, ideal);
  if (value <= healthyMax) return 2 / 3 + (1 / 3) * clampedFraction(value, ideal, healthyMax);
  return 1;
}
