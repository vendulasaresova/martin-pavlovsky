"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

import { Button } from "@/design-system/atoms/button";
import { cn } from "@/lib/utils";

// One service row on the client overview: name + progress + status always
// visible, the money/payment details behind a "Detaily" toggle.
export function AssignmentRow({
  title,
  status,
  details,
}: {
  title: ReactNode;
  status: ReactNode;
  details: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">{title}</div>
        <div className="flex items-center gap-2">
          {status}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-expanded={open}
            onClick={() => setOpen((prev) => !prev)}
          >
            Detaily
            <ChevronDown
              className={cn("transition-transform duration-200", open && "rotate-180")}
            />
          </Button>
        </div>
      </div>
      {open && (
        <div className="flex flex-wrap items-center justify-between gap-3 pl-1">
          {details}
        </div>
      )}
    </div>
  );
}
