import type { ServiceStep } from "@/lib/services-content";

// A hairline-divided spec list, not a numbered circle timeline — same
// divide-y rhythm the accordion row itself and the FAQ already use, so the
// "what happens" breakdown reads as part of the same page instead of a
// bolted-on decorative widget. No outer border-y — first/last step blend
// straight into the surrounding panel instead of framing themselves again.
// A plain muted index number sits beside each title (order still matters
// here), no marker shape to keep re-litigating.
export function ServiceSteps({ steps }: { steps: ServiceStep[] }) {
  return (
    <div className="flex flex-col divide-y divide-border/60">
      {steps.map((step, i) => (
        <div key={step.title} className="flex gap-4 py-4">
          <span className="w-5 shrink-0 text-sm font-medium tabular-nums text-muted-foreground">
            {i + 1}
          </span>
          <div className="flex flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-medium text-foreground">{step.title}</h4>
              {step.tag && (
                <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
                  {step.tag}
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground text-pretty">{step.body}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
