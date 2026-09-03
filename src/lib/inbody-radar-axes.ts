import type { ClientInbodyMeasurement } from "@/lib/db/queries/inbody";

// Shared between InbodyRadarChart (the chart shape) and the Měření page's
// plain-text legend (the same 6 axes spelled out as numbers) — kept in a
// plain module rather than exported from inbody-radar-chart.tsx itself:
// that file is "use client", and Next's RSC boundary turns *every* export
// of a client file into a client-reference stub when imported from a
// Server Component, not just the component — a Server Component doing
// `INBODY_RADAR_AXES.map(...)` on that stub fails at runtime ("not a
// function"), even though it type-checks fine.
export const INBODY_RADAR_AXES = [
  { key: "smmKg", label: "Svaly", unit: "kg" },
  { key: "bodyFatPercent", label: "Tuk", unit: "%" },
  { key: "visceralFatLevel", label: "Visc. tuk", unit: "" },
  { key: "bmi", label: "BMI", unit: "" },
  { key: "totalBodyWaterL", label: "Voda", unit: "l" },
  { key: "inbodyScore", label: "Skóre", unit: "" },
] as const satisfies readonly { key: keyof ClientInbodyMeasurement; label: string; unit: string }[];

export function formatInbodyAxisValue(value: number, unit: string) {
  const n = value.toLocaleString("cs-CZ", { maximumFractionDigits: 1 });
  return unit ? `${n} ${unit}` : n;
}

// Per-axis domain, padded 15%, computed from the client's full InBody
// history (not just two points) — same normalization InbodyRadarChart uses
// for its polygon shapes. Exported so the Měření page's legend can place
// dots at the exact same 0–1 position on a flat track, i.e. one "unrolled"
// spoke per row instead of a hexagon.
export function getInbodyAxisDomains(measurements: ClientInbodyMeasurement[]) {
  return INBODY_RADAR_AXES.map((axis) => {
    const values = measurements.map((m) => m[axis.key] as number);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = Math.max(max - min, 0.0001);
    const pad = range * 0.15;
    return { min: min - pad, max: max + pad };
  });
}

export function inbodyAxisFraction(value: number, domain: { min: number; max: number }) {
  return Math.min(1, Math.max(0, (value - domain.min) / (domain.max - domain.min)));
}
