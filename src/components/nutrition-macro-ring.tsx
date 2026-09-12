// wine is this app's reserved accent for emphasis/target moments (score
// badges, active nav state) — a neutral macro breakdown isn't one of those,
// so all three segments stay grayscale (foreground at three opacities)
// rather than pulling wine in as "just another chart color."
const MACRO_DEFS = [
  { key: "protein", label: "Bílkoviny", kcalPerG: 4, opacity: 1, dotClassName: "bg-foreground" },
  { key: "carb", label: "Sacharidy", kcalPerG: 4, opacity: 0.6, dotClassName: "bg-foreground/60" },
  { key: "fat", label: "Tuky", kcalPerG: 9, opacity: 0.3, dotClassName: "bg-foreground/30" },
] as const;

const SIZE_PRESETS = {
  default: { size: 140, stroke: 22 },
  sm: { size: 100, stroke: 16 },
};

// Ring is drawn from each macro's own kcal share (protein/carb g × 4, fat g
// × 9) rather than from dailyKcal directly — grams and the daily kcal
// target are entered independently, so their sum can drift a little from
// rounding. Deriving the arcs from the grams keeps the ring always a full
// circle; the center still shows the actual dailyKcal target.
export function MacroSplitRing({
  dailyKcal,
  proteinG,
  carbG,
  fatG,
  size = "default",
}: {
  dailyKcal: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  size?: keyof typeof SIZE_PRESETS;
}) {
  const grams = { protein: proteinG, carb: carbG, fat: fatG };
  const macros = MACRO_DEFS.map((def) => {
    const g = grams[def.key];
    const kcal = g * def.kcalPerG;
    return { ...def, g, kcal };
  });
  const sumKcal = macros.reduce((sum, m) => sum + m.kcal, 0);

  const { size: SIZE, stroke: STROKE } = SIZE_PRESETS[size];
  const RADIUS = (SIZE - STROKE) / 2;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

  const fractions = macros.map((m) => (sumKcal > 0 ? m.kcal / sumKcal : 0));
  const arcs = macros.map((m, i) => {
    const fraction = fractions[i];
    const segmentLength = fraction * CIRCUMFERENCE;
    const cumulative = fractions
      .slice(0, i)
      .reduce((sum, f) => sum + f * CIRCUMFERENCE, 0);
    return {
      ...m,
      fraction,
      dashArray: `${segmentLength} ${CIRCUMFERENCE - segmentLength}`,
      dashOffset: -cumulative,
    };
  });

  return (
    <div className="flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6">
      <div className="relative shrink-0" style={{ width: SIZE, height: SIZE }}>
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="img"
          aria-label={`Denní příjem ${dailyKcal} kcal, rozložení bílkovin, sacharidů a tuků`}
        >
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="var(--border)"
            strokeWidth={STROKE}
          />
          {arcs.map(
            (arc) =>
              arc.fraction > 0 && (
                <circle
                  key={arc.key}
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  fill="none"
                  stroke="var(--foreground)"
                  strokeOpacity={arc.opacity}
                  strokeWidth={STROKE}
                  strokeDasharray={arc.dashArray}
                  strokeDashoffset={arc.dashOffset}
                  transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
                />
              )
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={
              size === "sm"
                ? "text-lg font-semibold tracking-tight text-foreground"
                : "text-2xl font-semibold tracking-tight text-foreground"
            }
          >
            {dailyKcal}
          </span>
          <span className="text-[10px] text-muted-foreground">kcal/den</span>
        </div>
      </div>
      <div className="flex w-full max-w-64 flex-col gap-2">
        {arcs.map((arc) => (
          <div key={arc.key} className="flex items-center gap-2 text-sm">
            <span className={`size-2 shrink-0 rounded-full ${arc.dotClassName}`} />
            <span className="w-20 shrink-0 text-foreground">{arc.label}</span>
            <span className="tabular-nums text-muted-foreground">{Math.round(arc.g)} g</span>
            <span className="ml-auto shrink-0 tabular-nums text-muted-foreground">
              {Math.round(arc.fraction * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
