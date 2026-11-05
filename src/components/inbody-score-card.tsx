"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";

import { SingleMetricTrendChart } from "@/components/single-metric-trend-chart";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { ClientInbodyMeasurement } from "@/lib/db/queries/inbody";
import { computeFormScore, pointsWord, type FormScoreProfile } from "@/lib/form-score";

function formatDelta(value: number) {
  if (value === 0) return null;
  const sign = value > 0 ? "+" : "−";
  return `${sign}${Math.abs(value)} ${pointsWord(value)}`;
}

// `markerScore` (the dialog, while hovering an older scan) keeps the latest
// score visible behind the hovered one, as a faint arc up to it.
function ScoreRing({
  score,
  markerScore,
  size = 140,
  stroke = 24,
}: {
  score: number;
  markerScore?: number;
  size?: number;
  stroke?: number;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offsetFor = (value: number) =>
    circumference * (1 - Math.min(1, Math.max(0, value / 100)));
  const center = size / 2;
  const showMarker = markerScore !== undefined && markerScore !== score;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`Skóre formy: ${score} ze 100`}
      >
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--border)"
          strokeWidth={stroke}
        />
        {showMarker && (
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="var(--muted-foreground)"
            strokeOpacity={0.35}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offsetFor(markerScore)}
            transform={`rotate(-90 ${center} ${center})`}
          />
        )}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--foreground)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offsetFor(score)}
          transform={`rotate(-90 ${center} ${center})`}
          className="transition-[stroke-dashoffset] duration-300 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-semibold tracking-tight text-foreground">{score}</span>
        <span className="text-[10px] text-muted-foreground">ze 100</span>
      </div>
    </div>
  );
}

// One part of a scan's base score, as "points / max" with a bar, plus a
// short italic note on how that part is scored.
function ScorePart({
  label,
  note,
  points,
  max,
}: {
  label: string;
  note?: string;
  points: number;
  max: number;
}) {
  return (
    <div className="flex flex-col gap-1.5 py-3">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-muted-foreground">
          {label}
          {note && <em className="ml-1.5 text-xs">({note})</em>}
        </span>
        <span className="font-medium tabular-nums">
          {points} / {max}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-border">
        <div className="h-full rounded-full bg-foreground" style={{ width: `${(points / max) * 100}%` }} />
      </div>
    </div>
  );
}

// The single most general read on "how's the body doing overall" — Martin's
// own Skóre formy (lib/form-score.ts), as a big number in a ring rather than
// another list of six separate metrics (the radar chart already covers that
// detail). InBody's own score is only in the measurement detail. Clicking
// the tile opens the same kind of enlarged view as the radar chart: the
// score's course over every scan and what it's made of.
export function InbodyScoreCard({
  measurements,
  baseline,
  latest,
  profile,
}: {
  measurements: ClientInbodyMeasurement[];
  baseline: ClientInbodyMeasurement;
  latest: ClientInbodyMeasurement;
  profile: FormScoreProfile | null;
}) {
  const latestScore = computeFormScore(profile, latest);
  const baselineScore = computeFormScore(profile, baseline);
  // Which scan's breakdown "Z čeho se skládá" shows: the hovered point of
  // the course chart, otherwise the latest scan.
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!latestScore || !baselineScore) {
    return (
      <Card elevated className="h-full [--card-spacing:--spacing(8)]">
        <CardContent className="flex h-full flex-col items-center justify-center gap-2 text-center">
          <span className="text-sm font-medium text-foreground">Skóre formy</span>
          <span className="text-sm text-muted-foreground text-pretty">
            Doplň v anamnéze pohlaví a datum narození, ať můžu Skóre formy spočítat.
          </span>
        </CardContent>
      </Card>
    );
  }

  const comparing = measurements.length > 1;
  const score = latestScore.total;
  const delta = comparing ? score - baselineScore.total : 0;
  const trend = delta > 0 ? "Zlepšuje se" : delta < 0 ? "Mírně kleslo" : "Beze změny";
  const scores = measurements.map((m) => computeFormScore(profile, m));
  const history = measurements.map((m, i) => ({
    measuredAt: m.measuredAt,
    value: scores[i]?.total ?? 0,
  }));
  const shownIndex = hoveredIndex ?? measurements.length - 1;
  const shownParts = scores[shownIndex] ?? latestScore;
  const shownDate = new Date(`${measurements[shownIndex].measuredAt}T00:00:00`).toLocaleDateString(
    "cs-CZ"
  );

  return (
    <Dialog>
      <DialogTrigger
        render={
          <button
            type="button"
            className="h-full w-full cursor-zoom-in appearance-none border-0 bg-transparent p-0 text-left"
          />
        }
        aria-label="Zvětšit Skóre formy"
      >
        <Card elevated interactive className="h-full [--card-spacing:--spacing(8)]">
          <CardContent className="flex h-full flex-col items-center justify-center gap-4 text-center">
            <ScoreRing score={score} />
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-foreground">Skóre formy</span>
              {comparing && (
                <span className="text-xs text-muted-foreground">
                  {trend}
                  {delta !== 0 ? ` (${formatDelta(delta)})` : ""} od prvního měření
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogClose
          render={<Button variant="ghost" size="icon-sm" className="absolute top-2 left-2" />}
        >
          <ArrowLeft />
          <span className="sr-only">Zpět</span>
        </DialogClose>
        <DialogTitle className="pt-8 text-center sm:pt-0 sm:pl-9 sm:text-left">
          Skóre formy
        </DialogTitle>

        {/* items-start, not items-center: the caption below the ring
            switches between one line ("Poslední měření…") and two
            ("Měření … · aktuálně … bodů") while hovering the Průběh chart,
            and centering this row on its own height moved the ring itself
            up and down with it. Top-aligned, only the caption's own height
            changes — the ring stays put, same as the bars under it. */}
        <div className="grid grid-cols-1 items-start gap-6 sm:grid-cols-[auto_1fr]">
          <div className="flex justify-center">
            {/* w-40 (= the ring's own 160px): without a fixed width here,
                the longer hover caption below ("Měření … · aktuálně … bodů")
                widens this auto-sized grid column past the shorter default
                one, sliding the centered ring sideways with it. Fixed
                width, the caption just wraps in place instead. */}
            <div className="flex w-40 flex-col items-center gap-2">
              <ScoreRing
                score={scores[shownIndex]?.total ?? score}
                markerScore={hoveredIndex === null ? undefined : score}
                size={160}
                stroke={26}
              />
              {/* min-h-8 (two text-xs lines): the hover caption is longer
                  than the default one and wraps to a second line — without
                  a reserved height, that extra line changes the dialog's
                  own height, and since it's centered on the page, the whole
                  dialog (ring included) resettles a few px on every hover
                  in/out. */}
              <span className="min-h-8 text-center text-xs text-muted-foreground">
                {hoveredIndex === null
                  ? `Poslední měření ${shownDate}`
                  : `Měření ${shownDate} · aktuálně ${score} ${pointsWord(score)}`}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Průběh</span>
            {comparing ? (
              <SingleMetricTrendChart
                data={history}
                decimals={0}
                unitFor={pointsWord}
                deltaLabel="od prvního měření"
                onHoveredIndexChange={setHoveredIndex}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                Průběh uvidíš od druhého měření.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col">
          <span className="text-sm font-medium">
            Z čeho se skládá{" "}
            <span className="font-normal text-muted-foreground">
              ({hoveredIndex === null ? "poslední měření" : "měření"} {shownDate})
            </span>
          </span>
          <div className="flex flex-col divide-y divide-border">
            <ScorePart
              label="Tuk"
              note="čím blíž ideálnímu podílu tělesného tuku, tím víc bodů"
              points={shownParts.fat}
              max={40}
            />
            <ScorePart
              label="Svalová hmota"
              note="čím víc svalů vůči hmotnosti, tím víc bodů"
              points={shownParts.muscle}
              max={40}
            />
            <ScorePart
              label="Viscerální tuk"
              note="hranice se odvíjí od věku, každá úroveň nad ní ubírá body"
              points={shownParts.visceral}
              max={20}
            />
          </div>
          <p className="mt-3 text-xs text-muted-foreground text-pretty">
            Skóre počítám z podílu tuku, svalové hmoty vůči hmotnosti a viscerálního tuku
            podle tvého pohlaví a věku. Čím blíž jsi zdravým hodnotám, tím víc bodů.{" "}
            <strong className="font-semibold text-foreground">
              Je to ukazatel formy, ne zdravotní diagnóza.
            </strong>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
