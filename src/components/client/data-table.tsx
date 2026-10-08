// Shared compact data table — first column left-aligned label, every other
// column right-aligned tabular-nums. Originally lived in nutrition-plan.tsx;
// pulled out once the training plan pages needed the exact same look for
// their séries tables (Série/Opakování/Odpočinek/RPE).
export function Table({
  columns,
  rows,
  showHeader = true,
}: {
  columns: string[];
  rows: { key: string; cells: React.ReactNode[]; muted?: boolean }[];
  // False for a second Table stacked right under a first one (see
  // mereni/page.tsx's "show the rest" collapsible) — same columns, so
  // repeating the header row would just be noise.
  showHeader?: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        {showHeader && (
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
        )}
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.key}
              className={`border-b last:border-0 ${row.muted ? "text-muted-foreground" : ""}`}
            >
              {row.cells.map((cell, i) => (
                <td
                  key={i}
                  className={`py-1.5 ${i > 0 ? "text-right tabular-nums" : ""}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
