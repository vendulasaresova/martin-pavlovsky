"use client";

import { useRef, type ComponentProps } from "react";

import { Input } from "@/components/ui/input";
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
  inputMode,
}: {
  name: string;
  defaultValue: string;
  className?: string;
  placeholder?: string;
  type?: string;
  min?: string;
  inputMode?: ComponentProps<"input">["inputMode"];
}) {
  const lastSaved = useRef(defaultValue);

  return (
    <Input
      name={name}
      type={type}
      min={min}
      inputMode={inputMode}
      defaultValue={defaultValue}
      placeholder={placeholder}
      className={cn(className)}
      onBlur={(e) => {
        const value = e.currentTarget.value.trim();
        if (value && value !== lastSaved.current) {
          lastSaved.current = value;
          e.currentTarget.form?.requestSubmit();
        }
      }}
    />
  );
}
