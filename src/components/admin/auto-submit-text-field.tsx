"use client";

import { useRef, type ComponentProps } from "react";

import { Input } from "@/design-system/atoms/input";
import { cn } from "@/lib/utils";

// Type, click away, saved — for single-field renames (plan title, day name)
// where a separate save button would be one tap too many. Submits the
// surrounding form on blur, only if the value actually changed.
export function AutoSubmitTextField({
  name,
  defaultValue,
  className,
  placeholder,
  type,
  min,
  step,
  inputMode,
  allowEmpty = false,
  "aria-label": ariaLabel,
}: {
  name: string;
  defaultValue: string;
  className?: string;
  placeholder?: string;
  type?: string;
  min?: string;
  step?: string;
  inputMode?: ComponentProps<"input">["inputMode"];
  // Also save when the field is cleared (e.g. a mistyped zápis value);
  // off by default, where an empty value would mean an empty title.
  allowEmpty?: boolean;
  "aria-label"?: string;
}) {
  const lastSaved = useRef(defaultValue);

  return (
    <Input
      name={name}
      type={type}
      min={min}
      step={step}
      inputMode={inputMode}
      aria-label={ariaLabel}
      defaultValue={defaultValue}
      placeholder={placeholder}
      className={cn(className)}
      onBlur={(e) => {
        const value = e.currentTarget.value.trim();
        if ((value || allowEmpty) && value !== lastSaved.current) {
          lastSaved.current = value;
          e.currentTarget.form?.requestSubmit();
        }
      }}
    />
  );
}
