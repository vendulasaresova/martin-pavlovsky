"use client"

import * as React from "react"
import { Select as SelectPrimitive } from "@base-ui/react/select"
import { ChevronDownIcon } from "lucide-react"

import { SelectContent, SelectItem } from "@/design-system/molecules/select"
import { cn } from "@/lib/utils"

/**
 * One row of filters above a list, all the same quiet pill (`FilterSelect`). If toggles ever sit
 * next to them, use `ToggleGroup type="multiple"` (look `filter`) and split with `FilterDivider`.
 * Right-aligned: filters narrow a list; they are never primary actions. Add one only where a list
 * needs it.
 */
function FilterBar({
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { "aria-label": string }) {
  return (
    <div
      role="group"
      data-slot="filter-bar"
      className={cn("ml-auto flex flex-wrap items-center justify-end gap-x-1 gap-y-2", className)}
      {...props}
    >
      {children}
    </div>
  )
}

/** Thin vertical line between the toggles and the dropdowns. */
function FilterDivider() {
  return <span aria-hidden="true" className="mx-1.5 h-4 w-px bg-border" />
}

type FilterOption = { value: string; label: string }

/**
 * A dropdown filter as a pill: "Služba: Všechny ▾". Quiet (muted text) while it shows everything
 * (`value === allValue`), filled like an active toggle once it narrows the list.
 */
function FilterSelect({
  label,
  value,
  onValueChange,
  options,
  allValue,
  disabled,
}: {
  label: string
  value: string
  onValueChange: (value: string) => void
  options: FilterOption[]
  /** The option meaning "no filter"; the pill stays quiet while it is chosen. */
  allValue: string
  disabled?: boolean
}) {
  const active = value !== allValue
  const current = options.find((o) => o.value === value)?.label ?? ""

  return (
    <SelectPrimitive.Root
      items={options}
      value={value}
      onValueChange={(next) => onValueChange((next as string | null) ?? allValue)}
      disabled={disabled}
    >
      <SelectPrimitive.Trigger
        data-slot="filter-select"
        aria-label={`${label}: ${current}`}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-sm whitespace-nowrap transition-colors outline-none select-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40",
          active ? "bg-muted text-foreground" : "text-muted-foreground"
        )}
      >
        <span>
          {label}: <span className={cn(active && "font-medium")}>{current}</span>
        </span>
        <ChevronDownIcon aria-hidden="true" className="size-3.5 shrink-0 opacity-70" />
      </SelectPrimitive.Trigger>
      <SelectContent align="start" alignItemWithTrigger={false}>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </SelectPrimitive.Root>
  )
}

export { FilterBar, FilterDivider, FilterSelect }
export type { FilterOption }
