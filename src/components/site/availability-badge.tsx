import { Badge } from "@/design-system/atoms/badge";
import { cn } from "@/lib/utils";

// Hero status pill on the public site. `accepting` is a manual switch —
// there's no data source behind it yet.
//
// Text only, no status dot: a quiet label, not an attention grabber.
export function AvailabilityBadge({
  accepting = true,
  label,
  className,
}: {
  accepting?: boolean;
  /** Overrides the default accepting/not-accepting copy, e.g. a headcount. */
  label?: string;
  className?: string;
}) {
  return (
    <Badge variant="secondary" className={cn("w-fit py-1", className)}>
      {label ??
        (accepting
          ? "Aktuálně přijímám nové klienty"
          : "Kapacita je teď plná — napiš a ozvu se")}
    </Badge>
  );
}
