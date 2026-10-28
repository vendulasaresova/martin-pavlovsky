"use client";

import { useState } from "react";
import { ChevronDownIcon } from "lucide-react";

import { Table } from "@/components/client/data-table";
import { cn } from "@/lib/utils";

// Measurement log with a "Zobrazit starší" toggle. The older rows live in
// the *same* <table> from the start, just collapsed (see Table's
// collapsedFrom) — a second table under the first sized its columns
// independently, and adding the rows only on expand re-sized the columns,
// so either way the table jumped.
export function HistoryTable({
  columns,
  rows,
  visibleLimit,
}: {
  columns: string[];
  rows: { key: string; cells: React.ReactNode[] }[];
  visibleLimit: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const hiddenCount = rows.length - visibleLimit;

  return (
    <div className="flex flex-col gap-2">
      <Table columns={columns} rows={rows} collapsedFrom={expanded ? undefined : visibleLimit} />
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground outline-none hover:text-foreground"
        >
          {expanded ? "Skrýt starší" : `Zobrazit starší (${hiddenCount})`}
          <ChevronDownIcon
            className={cn("size-4 shrink-0 transition-transform duration-200", expanded && "rotate-180")}
          />
        </button>
      )}
    </div>
  );
}
