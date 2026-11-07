"use client"

import * as React from "react"
import { Check } from "lucide-react"
import { Radio as RadioPrimitive } from "@base-ui/react/radio"
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group"
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group"
import type { VariantProps } from "class-variance-authority"

import {
  toggleGroupItemVariants as itemVariants,
  toggleGroupVariants as groupVariants,
} from "@/design-system/molecules/toggle-group-variants"
import { cn } from "@/lib/utils"

type Look = VariantProps<typeof itemVariants>
const LookContext = React.createContext<{ type: "single" | "multiple"; look: Look }>({
  type: "single",
  look: {},
})

type Common = VariantProps<typeof groupVariants> & {
  /** `inverse`: chips on a dark band (bg-inverse). */
  tone?: "default" | "inverse"
  className?: string
  children: React.ReactNode
  /** Name the group, unless a surrounding `Fieldset` legend already does (then use aria-labelledby or nothing). */
  "aria-label"?: string
  "aria-labelledby"?: string
  disabled?: boolean
}

type SingleProps = Common & {
  type?: "single"
  value?: string | null
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Posts the chosen value with the surrounding form. */
  name?: string
  required?: boolean
}

type MultipleProps = Common & {
  type: "multiple"
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
}

type ToggleGroupProps = SingleProps | MultipleProps

/**
 * Pick one (`type="single"`, the default: radio semantics, arrow keys move the choice) or several
 * (`type="multiple"`: toggle buttons, e.g. a filter) from a small fixed set. `variant`: `chip`
 * (pills, the default for one), `filter` (quiet pills with a check, the default for several),
 * `segmented` (a pill track, for switching between views), `card` (bordered options with
 * richer content). One "selected" look per variant, the same everywhere.
 */
function ToggleGroup(props: ToggleGroupProps) {
  const { tone, className, children, type, ...rest } = props
  // Several-at-once is a filter unless asked otherwise: it gets the quiet filter look, not chips.
  const variant = props.variant ?? (type === "multiple" ? "filter" : "chip")
  const groupClassName = cn(groupVariants({ variant }), className)
  const look = { variant, tone }

  if (type === "multiple") {
    const { value, defaultValue, onValueChange, ...attrs } = rest as Omit<MultipleProps, keyof Common | "type">
    return (
      <LookContext.Provider value={{ type: "multiple", look }}>
        <ToggleGroupPrimitive
          data-slot="toggle-group"
          multiple
          value={value}
          defaultValue={defaultValue}
          onValueChange={(next) => onValueChange?.(next as string[])}
          className={groupClassName}
          {...attrs}
        >
          {children}
        </ToggleGroupPrimitive>
      </LookContext.Provider>
    )
  }

  const { value, defaultValue, onValueChange, ...attrs } = rest as Omit<SingleProps, keyof Common | "type">
  return (
    <LookContext.Provider value={{ type: "single", look }}>
      <RadioGroupPrimitive
        data-slot="toggle-group"
        value={value === null ? undefined : value}
        defaultValue={defaultValue}
        onValueChange={(next) => onValueChange?.(next as string)}
        className={groupClassName}
        {...attrs}
      >
        {children}
      </RadioGroupPrimitive>
    </LookContext.Provider>
  )
}

type ToggleGroupItemProps = {
  value: string
  /** Only when the visible text is shortened, e.g. "09:00" for "09:00 až 09:15". */
  "aria-label"?: string
  disabled?: boolean
  className?: string
  title?: string
  children: React.ReactNode
}

/** One option. Its text (or an `aria-label`-free icon + text) is its name. */
function ToggleGroupItem({ value, disabled, className, children, ...props }: ToggleGroupItemProps) {
  const { type, look } = React.useContext(LookContext)
  const itemClassName = cn(itemVariants(look), className)

  if (type === "multiple") {
    return (
      <TogglePrimitive
        data-slot="toggle-group-item"
        value={value}
        disabled={disabled}
        className={itemClassName}
        {...props}
      >
        {look.variant === "filter" && (
          <Check aria-hidden="true" className="-ml-0.5 hidden size-3 in-data-pressed:block" strokeWidth={2.5} />
        )}
        {children}
      </TogglePrimitive>
    )
  }

  return (
    <RadioPrimitive.Root
      data-slot="toggle-group-item"
      value={value}
      disabled={disabled}
      className={itemClassName}
      {...props}
    >
      {children}
    </RadioPrimitive.Root>
  )
}

export { ToggleGroup, ToggleGroupItem }
export type { ToggleGroupItemProps, ToggleGroupProps }
