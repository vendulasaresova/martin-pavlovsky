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

  const handleMouseMove = useCallback(
    (event: React.MouseEvent<SVGSVGElement>) => {
      if (xPositions.length === 0) return;
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0) return;
      const x = ((event.clientX - rect.left) / rect.width) * viewBoxWidth;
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

  const handleMouseLeave = useCallback(() => {
    setHoveredIndex(null);
    onHoveredIndexChange?.(null);
  }, [onHoveredIndexChange]);

  return { svgRef, hoveredIndex, handleMouseMove, handleMouseLeave };
}
