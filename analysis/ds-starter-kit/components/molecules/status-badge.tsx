import * as React from "react";
import { CircleCheck, CircleDashed, CircleX, Loader2, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";

// Needs Badge variants `success`, `warning`, `destructive`, `secondary` (see README, step 2).
const STATUS = {
  done: { variant: "success", icon: CircleCheck, label: "Hotovo" },
  failed: { variant: "destructive", icon: CircleX, label: "Chyba" },
  warning: { variant: "warning", icon: TriangleAlert, label: "Pozor" },
  running: { variant: "secondary", icon: Loader2, label: "Probíhá" },
  skipped: { variant: "secondary", icon: CircleDashed, label: "Přeskočeno" },
} as const;

interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: keyof typeof STATUS;
  /** Overrides the default label ("Hotovo", "Chyba", …). */
  children?: React.ReactNode;
}

/**
 * A status as color + icon + text (never color alone): `done`, `failed`, `warning`, `running`
 * (spinning icon) or `skipped`. One status has one look in every part of the app.
 */
const StatusBadge = React.forwardRef<HTMLSpanElement, StatusBadgeProps>(function StatusBadge(
  { status, children, ...props },
  ref,
) {
  const { variant, icon: Icon, label } = STATUS[status];
  return (
    <Badge ref={ref} variant={variant} {...props}>
      <Icon className={status === "running" ? "animate-spin motion-reduce:animate-none" : undefined} aria-hidden />
      {children ?? label}
    </Badge>
  );
});
StatusBadge.displayName = "StatusBadge";

export { StatusBadge };
export type { StatusBadgeProps };
