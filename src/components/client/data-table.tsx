import { ShowMoreCell } from "@/components/show-more-list";

// Shared compact data table — first column left-aligned label, every other
// column right-aligned tabular-nums. Originally lived in nutrition-plan.tsx;
// pulled out once the training plan pages needed the exact same look for
// their séries tables (Série/Opakování/Odpočinek/RPE).
export function Table({
  columns,
  rows,
  collapsedFrom,
}: {
  columns: string[];
  rows: { key: string; cells: React.ReactNode[]; muted?: boolean }[];
  // Rows from this index on stay in the table but render zero-height and
  // invisible (inert, so their buttons can't be tabbed to). They still take
  // part in column sizing, so revealing them later (history-table.tsx's
  // "Zobrazit starší") doesn't make the columns jump.
  collapsedFrom?: number;
}) {
  const lastVisible = (collapsedFrom ?? rows.length) - 1;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            {columns.map((col, i) => (
              <th
                key={col}
                className={`py-2 font-medium ${i > 0 ? "text-right" : ""}`}
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => {
            const collapsed = rowIndex > lastVisible;
            return (
              <tr
                key={row.key}
                inert={collapsed}
                aria-hidden={collapsed || undefined}
                className={`${rowIndex < lastVisible ? "border-b" : ""} ${row.muted ? "text-muted-foreground" : ""}`}
              >
                {row.cells.map((cell, i) => (
                  <td
                    key={i}
                    className={`${collapsed ? "py-0" : "py-1.5"} ${i > 0 ? "text-right tabular-nums" : ""}`}
                  >
                    <ShowMoreCell collapsed={collapsed}>{cell}</ShowMoreCell>
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
