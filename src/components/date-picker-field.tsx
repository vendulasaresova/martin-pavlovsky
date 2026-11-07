"use client";

import { useState } from "react";
import { format } from "date-fns";
import { cs } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";

import { Button } from "@/design-system/atoms/button";
import { Calendar } from "@/design-system/molecules/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/design-system/molecules/popover";
import { useFieldControl } from "@/design-system/molecules/field";

export function DatePickerField({
  id,
  name,
  defaultValue,
  onValueChange,
}: {
  // Forwarded onto the trigger button. Inside a Field it's wired up
  // automatically (useFieldControl); only needed for a bare <Label htmlFor>.
  id?: string;
  name: string;
  defaultValue?: string; // "YYYY-MM-DD"
  // Optional — only needed by callers driving submission from controlled
  // state (e.g. a Sheet with useTransition) rather than reading the hidden
  // input via FormData on a plain form action.
  onValueChange?: (value: string) => void;
}) {
  const [date, setDate] = useState<Date | undefined>(
    defaultValue ? new Date(`${defaultValue}T00:00:00`) : undefined
  );
  const [open, setOpen] = useState(false);
  const fieldProps = useFieldControl(id);

  return (
    <>
      <input
        type="hidden"
        name={name}
        value={date ? format(date, "yyyy-MM-dd") : ""}
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              {...fieldProps}
              id={fieldProps.id ?? id}
              type="button"
              variant="outline"
              className="w-full justify-start font-normal"
            />
          }
        >
          <CalendarIcon className="opacity-60" />
          {date ? format(date, "d. M. yyyy", { locale: cs }) : "Vyberte datum"}
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0">
          <Calendar
            mode="single"
            selected={date}
            defaultMonth={date}
            locale={cs}
            onSelect={(selected) => {
              setDate(selected);
              setOpen(false);
              if (selected) onValueChange?.(format(selected, "yyyy-MM-dd"));
            }}
          />
        </PopoverContent>
      </Popover>
    </>
  );
}
