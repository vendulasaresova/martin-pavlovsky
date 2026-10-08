import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// Hero status pill on the public site. `accepting` is a manual switch —
// there's no data source behind it yet.
//
// Colour: a static brand-red dot (#ad222b, the same wine accent the client
// zone uses) — the public site's --wine token is still grayscale, so a bare
// bg-wine would render black here. When not accepting, the dot is a muted
// grey instead, with a different label.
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
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#ad222b] opacity-75" />
        )}
        <span
          className={cn(
            "relative inline-flex size-2 rounded-full",
            accepting ? "bg-[#ad222b]" : "bg-muted-foreground"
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
