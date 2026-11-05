"use client";

import { useCallback, useRef, useState } from "react";

// Tracks which data point the mouse is nearest to, in the chart's own SVG
// viewBox coordinate space — so the bare line charts (visx gives us the
// scale/curve math, not interaction) can draw a crosshair + value on hover.
// `onHoveredIndexChange` lets a parent follow the hovered point too (e.g. the
// Skóre formy dialog swaps its score breakdown to the hovered scan).
export function useChartHover(
  xPositions: number[],
  viewBoxWidth: number,
  onHoveredIndexChange?: (index: number | null) => void
) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const updateFromClientX = useCallback(
    (clientX: number) => {
      if (xPositions.length === 0) return;
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0) return;
      const x = ((clientX - rect.left) / rect.width) * viewBoxWidth;
      let closest = 0;
      let closestDist = Infinity;
      for (let i = 0; i < xPositions.length; i++) {
        const dist = Math.abs(xPositions[i] - x);
        if (dist < closestDist) {
          closestDist = dist;
          closest = i;
        }
      }
      setHoveredIndex(closest);
      onHoveredIndexChange?.(closest);
    },
    [xPositions, viewBoxWidth, onHoveredIndexChange]
  );

  const handleMouseMove = useCallback(
    (event: React.MouseEvent<SVGSVGElement>) => updateFromClientX(event.clientX),
    [updateFromClientX]
  );

  const handleMouseLeave = useCallback(() => {
    setHoveredIndex(null);
    onHoveredIndexChange?.(null);
  }, [onHoveredIndexChange]);

  // Same tracking as the mouse, from a touch: a tap shows the nearest point
  // right away (touchstart), dragging the finger traces across points
  // (touchmove) — there's no touch equivalent of mouseleave, so unlike the
  // mouse it deliberately stays shown once you lift your finger, instead of
  // vanishing the instant you do.
  const handleTouchMove = useCallback(
    (event: React.TouchEvent<SVGSVGElement>) => {
      const touch = event.touches[0];
      if (touch) updateFromClientX(touch.clientX);
    },
    [updateFromClientX]
  );

  return { svgRef, hoveredIndex, handleMouseMove, handleMouseLeave, handleTouchMove };
}
