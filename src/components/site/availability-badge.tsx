import { Badge } from "@/design-system/atoms/badge";
import { cn } from "@/lib/utils";

// Hero status pill on the public site. `accepting` is a manual switch —
// there's no data source behind it yet.
//
// A small green dot that softly pulses while accepting (the usual "open /
// online" sign), grey and still when full. The text carries the meaning;
// the dot only signals it at a glance.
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
    <Badge variant="secondary" className={cn("w-fit gap-2 py-1", className)}>
      <span aria-hidden="true" className="relative flex size-2 shrink-0">
        {accepting && (
          <span className="absolute inline-flex size-full rounded-full bg-online opacity-60 motion-safe:animate-ping" />
        )}
        <span
          className={cn(
            "relative inline-flex size-2 rounded-full",
            accepting ? "bg-online" : "bg-muted-foreground"
          )}
        />
      </span>
      {label ??
        (accepting
          ? "Aktuálně přijímám nové klienty"
          : "Kapacita je teď plná, napiš a ozvu se")}
    </Badge>
  );
}
