"use client";

import { useRef, useState } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/design-system/molecules/select";

// Base UI's Select manages its own value/open state and doesn't post through
// native FormData, unlike a real <select> — so it's paired with a hidden
// input kept in sync via onValueChange, letting every surrounding form stay
// a plain <form action={serverAction}> with no other changes needed.
export function FormSelect({
  id,
  name,
  defaultValue,
  placeholder,
  options,
  className,
  "aria-label": ariaLabel,
  autoSubmit = false,
  onValueChange,
}: {
  // Forwarded onto the trigger button. Inside a Field, Base UI links the
  // label to the trigger by itself; only needed for a bare <Label htmlFor>.
  id?: string;
  name: string;
  defaultValue?: string;
  placeholder: string;
  options: { value: string; label: string }[];
  className?: string;
  /** Only without a surrounding Field. */
  "aria-label"?: string;
  autoSubmit?: boolean;
  // Optional — for a caller that needs to react to the choice itself (e.g.
  // show/hide another field), separate from autoSubmit's "post the form".
  onValueChange?: (value: string | null) => void;
}) {
  const [value, setValue] = useState<string | null>(defaultValue ?? null);
  const hiddenInputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <input ref={hiddenInputRef} type="hidden" name={name} value={value ?? ""} />
      <Select
        items={options}
        value={value}
        onValueChange={(next) => {
          setValue(next ?? null);
          onValueChange?.(next ?? null);
          if (autoSubmit) {
            // Wait a tick so the hidden input's new value is committed
            // before the form reads it.
            requestAnimationFrame(() => {
              hiddenInputRef.current?.form?.requestSubmit();
            });
          }
        }}
      >
        <SelectTrigger id={id} aria-label={ariaLabel} className={className}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
