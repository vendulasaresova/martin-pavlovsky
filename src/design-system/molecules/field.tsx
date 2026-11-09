"use client"

import * as React from "react"
import { Field as FieldPrimitive } from "@base-ui/react/field"
import { Fieldset as FieldsetPrimitive } from "@base-ui/react/fieldset"
import { cva, type VariantProps } from "class-variance-authority"
import { CircleAlert } from "lucide-react"

import { cn } from "@/lib/utils"

const fieldVariants = cva("flex min-w-0 flex-col", {
  variants: {
    size: {
      default: "gap-1.5",
      // Dense admin rows: smaller label, tighter gap
      sm: "gap-1",
    },
  },
  defaultVariants: { size: "default" },
})

const labelVariants = cva(
  "flex items-center gap-2 leading-none font-medium select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
  {
    variants: { size: { default: "text-sm", sm: "text-xs" } },
    defaultVariants: { size: "default" },
  }
)

type FieldIds = {
  labelId: string
  controlId: string
  descriptionId?: string
  errorId?: string
  invalid: boolean
  /** A custom control announces its id so the label's htmlFor points at it. */
  setCustomControlId: (id: string | null) => void
}

const errorClassName = "flex items-start gap-1.5 text-xs text-destructive [&>svg]:mt-px [&>svg]:size-3.5 [&>svg]:shrink-0"

const FieldContext = React.createContext<FieldIds | null>(null)

/**
 * Wires a control Base UI doesn't link by itself (a textarea, a popover button, a rich-text
 * editor) into the surrounding `Field`: spread the result onto its focusable element. Returns
 * an empty object outside a Field. Base UI controls (Input, Select, Combobox, Checkbox) need
 * nothing.
 */
function useFieldControl(ownId?: string) {
  const field = React.useContext(FieldContext)
  const setCustomControlId = field?.setCustomControlId
  const id = ownId ?? field?.controlId
  React.useEffect(() => {
    if (!setCustomControlId || !id) return
    setCustomControlId(id)
    return () => setCustomControlId(null)
  }, [setCustomControlId, id])

  if (!field) return {}
  const describedBy = [field.descriptionId, field.errorId].filter(Boolean).join(" ")
  return {
    id,
    "aria-labelledby": field.labelId,
    "aria-describedby": describedBy || undefined,
    "aria-invalid": field.invalid || undefined,
  }
}

/**
 * The surrounding Field's label and message ids, without claiming the label's htmlFor. For a
 * control made of several parts that labels itself as a group (`role="group"` +
 * `aria-labelledby`), like hour + minute selects.
 */
function useFieldGroup() {
  const field = React.useContext(FieldContext)
  if (!field) return {}
  const describedBy = [field.descriptionId, field.errorId].filter(Boolean).join(" ")
  return {
    role: "group" as const,
    "aria-labelledby": field.labelId,
    "aria-describedby": describedBy || undefined,
  }
}

type FieldMessagesProps = { description?: React.ReactNode; error?: React.ReactNode }

function Messages({
  description,
  error,
  ids,
}: FieldMessagesProps & { ids: { description: string; error: string } }) {
  return (
    <>
      {description && (
        <FieldPrimitive.Description id={ids.description} className="text-xs text-muted-foreground">
          {description}
        </FieldPrimitive.Description>
      )}
      {error && (
        <FieldPrimitive.Error id={ids.error} match role="alert" className={errorClassName}>
          <CircleAlert aria-hidden />
          <span>{error}</span>
        </FieldPrimitive.Error>
      )}
    </>
  )
}

type FieldProps = Omit<React.ComponentProps<"div">, "children"> &
  VariantProps<typeof fieldVariants> &
  FieldMessagesProps & {
    /** The visible label. */
    label: React.ReactNode
    /** Point the label at a specific element id; only needed for custom controls. */
    htmlFor?: string
    /** A small link on the label's row, right-aligned, e.g. „Zapomenuté heslo?“. */
    labelAction?: React.ReactNode
    disabled?: boolean
    children: React.ReactNode
  }

/**
 * One form control with its label, optional help text and inline error (icon + text under the
 * control), wired together for screen readers: the label names the control, help and error are read with it, an error marks it
 * invalid. Base UI controls inside (Input, Textarea, Select, Combobox, Checkbox) are linked
 * automatically. `size="sm"` for dense admin rows. Several controls under one heading: `Fieldset`.
 */
function Field({
  label,
  description,
  error,
  htmlFor,
  labelAction,
  size,
  disabled,
  className,
  children,
  ...props
}: FieldProps) {
  const id = React.useId()
  const ids = {
    label: `${id}-label`,
    control: `${id}-control`,
    description: `${id}-description`,
    error: `${id}-error`,
  }
  const [customControlId, setCustomControlId] = React.useState<string | null>(null)
  const hasDescription = Boolean(description)
  const invalid = Boolean(error)
  const context = React.useMemo<FieldIds>(
    () => ({
      labelId: ids.label,
      controlId: ids.control,
      descriptionId: hasDescription ? ids.description : undefined,
      errorId: invalid ? ids.error : undefined,
      invalid,
      setCustomControlId,
    }),
    [ids.label, ids.control, ids.description, ids.error, hasDescription, invalid]
  )

  return (
    <FieldPrimitive.Root
      data-slot="field"
      invalid={Boolean(error) || undefined}
      disabled={disabled}
      className={cn(fieldVariants({ size }), className)}
      {...props}
    >
      <FieldContext.Provider value={context}>
        {labelAction ? (
          <div className="flex items-baseline justify-between gap-3">
            <FieldPrimitive.Label
              id={ids.label}
              htmlFor={htmlFor ?? customControlId ?? undefined}
              className={labelVariants({ size })}
            >
              {label}
            </FieldPrimitive.Label>
            <span className="text-xs">{labelAction}</span>
          </div>
        ) : (
          <FieldPrimitive.Label
            id={ids.label}
            htmlFor={htmlFor ?? customControlId ?? undefined}
            className={labelVariants({ size })}
          >
            {label}
          </FieldPrimitive.Label>
        )}
        {children}
        <Messages description={description} error={error} ids={ids} />
      </FieldContext.Provider>
    </FieldPrimitive.Root>
  )
}

type FieldsetProps = Omit<React.ComponentProps<"fieldset">, "children"> &
  VariantProps<typeof fieldVariants> &
  FieldMessagesProps & {
    /** The heading of the group, styled like a field label. */
    legend: React.ReactNode
    children: React.ReactNode
  }

/**
 * A group of controls under one heading: a set of choice cards, a calendar plus time slots, the
 * hour and minute of a time. Each control inside still needs its own name (a `Field`, a visible
 * option text, or an `aria-label`).
 */
function Fieldset({ legend, description, error, size, className, children, ...props }: FieldsetProps) {
  const id = React.useId()
  const ids = { label: `${id}-legend`, description: `${id}-description`, error: `${id}-error` }

  return (
    <FieldsetPrimitive.Root
      data-slot="fieldset"
      className={cn("m-0 border-0 p-0", fieldVariants({ size }), className)}
      {...props}
    >
      <FieldsetPrimitive.Legend id={ids.label} className={labelVariants({ size })}>
        {legend}
      </FieldsetPrimitive.Legend>
      {children}
      {description && (
        <p id={ids.description} className="text-xs text-muted-foreground">
          {description}
        </p>
      )}
      {error && (
        <p id={ids.error} role="alert" className={errorClassName}>
          <CircleAlert aria-hidden />
          <span>{error}</span>
        </p>
      )}
    </FieldsetPrimitive.Root>
  )
}

export { Field, Fieldset, useFieldControl, useFieldGroup }
export type { FieldProps, FieldsetProps }
