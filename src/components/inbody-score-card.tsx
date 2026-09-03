import { Card, CardContent } from "@/components/ui/card";
import type { ClientInbodyMeasurement } from "@/lib/db/queries/inbody";

function formatDelta(value: number, digits = 1) {
  if (value === 0) return null;
  const sign = value > 0 ? "+" : "−";
  return `${sign} ${Math.abs(value).toLocaleString("cs-CZ", { maximumFractionDigits: digits })}`;
}

// The single most general read on "how's the body doing overall" — InBody's
// own composite score, as a big number in a ring rather than another list of
// six separate metrics (the radar chart already covers that detail).
export function InbodyScoreCard({
  measurements,
  baseline,
  latest,
}: {
  measurements: ClientInbodyMeasurement[];
  baseline: ClientInbodyMeasurement;
  latest: ClientInbodyMeasurement;
}) {
  const comparing = measurements.length > 1;
  const score = latest.inbodyScore;
  const delta = comparing ? score - baseline.inbodyScore : 0;
  const fraction = Math.min(1, Math.max(0, score / 100));

  const SIZE = 140;
  const STROKE = 24;
  const RADIUS = (SIZE - STROKE) / 2;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
  const OFFSET = CIRCUMFERENCE * (1 - fraction);

  const trend = delta > 0 ? "Zlepšuje se" : delta < 0 ? "Mírně kleslo" : "Beze změny";

  return (
    <Card className="h-full rounded-2xl [--card-spacing:--spacing(8)]">
      <CardContent className="flex h-full flex-col items-center justify-center gap-4 text-center">
        <div className="relative" style={{ width: SIZE, height: SIZE }}>
          <svg
            width={SIZE}
            height={SIZE}
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            role="img"
            aria-label={`Celkové InBody skóre: ${score} ze 100`}
          >
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke="var(--border)"
              strokeWidth={STROKE}
            />
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke="var(--foreground)"
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={OFFSET}
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-semibold tracking-tight text-foreground">
              {score}
            </span>
            <span className="text-[10px] text-muted-foreground">ze 100</span>
          </div>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium text-foreground">Celkové skóre těla</span>
          {comparing && (
            <span className="text-xs text-muted-foreground">
              {trend}
              {delta !== 0 ? ` (${formatDelta(delta, 0)})` : ""} od prvního měření
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
