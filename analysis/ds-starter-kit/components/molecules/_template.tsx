import * as React from "react";

import { useControllableState } from "@/hooks/use-controllable-state";
import { cn } from "@/lib/utils";

interface ExpandableProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  title: string;
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * One sentence on what it is and when to use it (the catalog agents choose from). Copy this file
 * for a new molecule: `forwardRef`, other attributes to the root via `...props`, exported
 * `XProps`, state named like Radix and held in `useControllableState`.
 */
const Expandable = React.forwardRef<HTMLDivElement, ExpandableProps>(function Expandable(
  { title, open, defaultOpen = false, onOpenChange, className, children, ...props },
  ref,
) {
  const [isOpen, setOpen] = useControllableState({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const id = React.useId();

  return (
    <div ref={ref} className={cn("flex flex-col gap-2", className)} {...props}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={() => setOpen(!isOpen)}
        className="text-left text-sm font-medium"
      >
        {title}
      </button>
      <div id={id} hidden={!isOpen}>
        {children}
      </div>
    </div>
  );
});
Expandable.displayName = "Expandable";

export { Expandable };
export type { ExpandableProps };
