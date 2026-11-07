import Image from "next/image";
import type { ReactNode } from "react";

import { FeatureList } from "@/components/site/page-section";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { cn } from "@/lib/utils";

export type ScreenshotTile = {
  src: string;
  alt: string;
  // Zoom into one part of the screenshot (e.g. "20% 80%") so repeated
  // images still read as different views of the app.
  focus?: string;
  zoom?: number;
  // Which side of the screenshot the tile crops to before zooming, as CSS
  // object-position — defaults to the top-left corner.
  position?: string;
};

// Three overlapping, hairline-ringed frames — back one top-right, middle
// left, front bottom-right — so the screenshots read as a collage instead
// of one full-width slab.
const TILE_POSITIONS = [
  "right-0 top-0 z-0 w-[72%] aspect-[2527/1549]",
  "left-0 top-[28%] z-10 w-[56%] aspect-[4/3]",
  "right-[4%] bottom-0 z-20 w-[48%] aspect-[4/3]",
];

function ScreenshotCollage({ tiles }: { tiles: ScreenshotTile[] }) {
  return (
    <div className="relative aspect-[5/4] w-full">
      {tiles.slice(0, TILE_POSITIONS.length).map((tile, index) => (
        <div
          key={index}
          className={cn(
            "absolute overflow-hidden rounded-xl bg-background shadow-xl ring-1 ring-foreground/10",
            TILE_POSITIONS[index]
          )}
        >
          <Image
            src={tile.src}
            alt={tile.alt}
            fill
            // Zoomed tiles need roughly twice the pixels of their box to stay sharp.
            sizes="(min-width: 1024px) 900px, 140vw"
            className="object-cover"
            style={{
              objectPosition: tile.position ?? "0% 0%",
              transform: `scale(${tile.zoom ?? 1})`,
              transformOrigin: tile.focus ?? "0% 0%",
            }}
          />
        </div>
      ))}
    </div>
  );
}

// Client-zone showcase: text column (eyebrow → title → description → wine
// checklist) next to a screenshot collage. Shared by the homepage and the
// service detail pages.
export function AppShowcase({
  eyebrow,
  title,
  description,
  items,
  tiles,
}: {
  eyebrow: string;
  title: ReactNode;
  description: ReactNode;
  items?: string[];
  tiles: ScreenshotTile[];
}) {
  return (
    <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
      <div className="flex max-w-xl flex-col gap-3">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="text-3xl font-medium tracking-tight text-balance">{title}</h2>
        <p className="text-lg text-muted-foreground text-pretty">{description}</p>
        {items && <FeatureList items={items} className="mt-4" />}
      </div>
      <ScreenshotCollage tiles={tiles} />
    </div>
  );
}
