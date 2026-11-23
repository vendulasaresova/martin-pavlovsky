"use client"

import type * as React from "react"
import { Check } from "lucide-react"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/design-system/molecules/tooltip"
import { cn } from "@/lib/utils"

type StepperStep = {
  /** The step's name, shown in a tooltip and read by screen readers. */
  label: string
  /** The step's own icon, e.g. `<Target />`. */
  icon: React.ReactNode
}

type StepperProps = {
  steps: StepperStep[]
  /** Index of the step the user is on. Steps before it count as done. */
  current: number
  /** Called when a done step is clicked, to go back to it. Without it the dots are not buttons. */
  onStepClick?: (index: number) => void
  className?: string
}

/**
 * A row of dots across the top of a multi-step form: one per step, joined by a line. A done step is
 * black with a check (and can be clicked to go back to it), the current one black with its icon,
 * the ones ahead slate (the `emphasis` tone of the intake prompt) with their icon. Each dot's step
 * name is in a tooltip. The dots spread over the full width.
 */
function Stepper({ steps, current, onStepClick, className }: StepperProps) {
  return (
    <nav aria-label="Kroky" data-slot="stepper" className={className}>
      <ol className="flex items-center">
        {steps.map((step, index) => {
          const done = index < current
          const active = index === current
          const clickable = done && !!onStepClick
          const dot = (
            <span
              className={cn(
                "flex size-9 items-center justify-center rounded-full transition-colors [&_svg]:size-4",
                done || active
                  ? "bg-primary text-primary-foreground"
                  : "bg-emphasis text-emphasis-foreground"
              )}
            >
              {done ? <Check strokeWidth={2} /> : step.icon}
            </span>
          )
          return (
            // Every step after the first grows with its connecting line, so
            // the dots spread over the full width.
            <li key={step.label} className={cn("flex items-center", index > 0 && "flex-1")}>
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className={cn("mx-2 h-px min-w-3 flex-1", index <= current ? "bg-primary" : "bg-border")}
                />
              )}
              <Tooltip>
                <TooltipTrigger
                  render={
                    clickable ? (
                      <button
                        type="button"
                        onClick={() => onStepClick(index)}
                        className="cursor-pointer rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring"
                      />
                    ) : (
                      <span tabIndex={0} className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring" />
                    )
                  }
                  aria-current={active ? "step" : undefined}
                  aria-label={`${index + 1}. ${step.label}${done ? " (hotovo)" : ""}`}
                >
                  {dot}
                </TooltipTrigger>
                <TooltipContent side="bottom">{step.label}</TooltipContent>
              </Tooltip>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export { Stepper }
export type { StepperProps, StepperStep }
