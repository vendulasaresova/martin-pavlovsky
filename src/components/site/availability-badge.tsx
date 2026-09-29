import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// Hero status pill on the public site. `accepting` is a manual switch —
// there's no data source behind it yet.
//
// Colour: a static green dot. Green is the established "available / open
// now / online" affordance (presence dots, "in stock", store hours), so it
// reads instantly as a positive, welcoming status — which is the point of
// "přijímám nové klienty". Red would signal an error/stop, amber a warning;
// neither fits. This system has no success token, so emerald is a
// deliberate, single-purpose exception to the grayscale palette. When not
// accepting, the dot is a muted grey instead, with a different label.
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
      <span className="relative flex size-2 shrink-0">
        {accepting && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75" />
        )}
        <span
          className={cn(
            "relative inline-flex size-2 rounded-full",
            accepting ? "bg-emerald-500" : "bg-muted-foreground"
          )}
        />
      </span>
      {label ??
        (accepting
          ? "Aktuálně přijímám nové klienty"
          : "Kapacita je teď plná — napiš a ozvu se")}
    </Badge>
  );
}
