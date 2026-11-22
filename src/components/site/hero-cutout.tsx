import Image from "next/image";

import { cn } from "@/lib/utils";

// Martin's cut-out photo in a page hero, shared by the homepage and /o-mne.
// Two pieces, because they sit in different places of the hero:
//   HeroCutoutCard   – the photo in a full-width grey card. Phones only by
//                      default (inside the text column, under the
//                      subheading); /o-mne also shows it from sm up.
//   HeroCutoutFigure – from sm up: the big cut-out standing on the dark
//                      strip below the hero, with his own soft outline
//                      behind him.
// Each photo is a 1000×1762 PNG cut-out; its outline mask (1640×2081) is the
// cut-out's alpha grown and feathered, generated once from the photo.
export type HeroCutoutPhoto = {
  src: string;
  /** The grown, feathered outline mask made from `src`. */
  silhouette: string;
  alt: string;
};

export function HeroCutoutCard({
  photo,
  className,
}: {
  photo: Pick<HeroCutoutPhoto, "src" | "alt">;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative h-64 w-full overflow-hidden rounded-2xl bg-secondary sm:hidden",
        className
      )}
    >
      <Image
        src={photo.src}
        alt={photo.alt}
        width={1000}
        height={1762}
        priority
        sizes="(min-width: 640px) 400px, 200px"
        className="absolute top-[6%] left-1/2 h-[106%] w-auto max-w-none -translate-x-1/2"
      />
    </div>
  );
}

export function HeroCutoutFigure({ photo }: { photo: HeroCutoutPhoto }) {
  return (
    // Clipped at the bottom edge only (the photo is pushed a little below
    // it, so the torso reads shorter); the outline stays free at the top and
    // sides.
    <div
      className="relative mx-auto hidden w-full max-w-lg self-end sm:block sm:max-w-xl lg:-mr-10 lg:max-w-none"
      style={{ clipPath: "inset(-100vh -100vw 0 -100vw)" }}
    >
      {/* Height-capped and centered, in a box the size of the photo so the
          outline lines up with it; its bottom 9% hangs below the clip edge. */}
      <div className="relative mx-auto mt-8 -mb-[2.9rem] aspect-[1400/2467] h-[32rem] lg:mt-12 lg:-mb-[3.3rem] lg:h-[37rem]">
        {/* His own outline, grown all round in a tone between ink-100 and
            ink-200 and fading out, so he doesn't sit flat on the page. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-[-32%] -z-10 aspect-[1640/2081] w-[164%]"
          style={{
            backgroundColor: "color-mix(in srgb, var(--ink-100), var(--ink-200))",
            maskImage: `url(${photo.silhouette})`,
            maskSize: "100% 100%",
            WebkitMaskImage: `url(${photo.silhouette})`,
            WebkitMaskSize: "100% 100%",
          }}
        />
        <Image
          src={photo.src}
          alt={photo.alt}
          width={1000}
          height={1762}
          priority
          sizes="320px"
          className="block h-full w-full"
        />
      </div>
    </div>
  );
}

// Any other cut-out in the same grey rounded card (e.g. the quote photo on
// /o-mne): the photo stands on the card's bottom edge, scaled to fit.
export function CutoutCard({
  photo,
  className,
  sizes,
}: {
  photo: { src: string; alt: string; width: number; height: number };
  className?: string;
  sizes: string;
}) {
  return (
    <div className={cn("relative overflow-hidden rounded-2xl bg-secondary", className)}>
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        sizes={sizes}
        className="object-contain object-bottom pt-6"
      />
    </div>
  );
}
