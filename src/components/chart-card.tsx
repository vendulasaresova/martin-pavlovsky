import { Card, CardContent } from "@/design-system/molecules/card";

export function ChartCard({
  title,
  titleAction,
  children,
  interactive = false,
}: {
  title: string;
  titleAction?: React.ReactNode;
  children: React.ReactNode;
  interactive?: boolean;
}) {
  return (
    <Card interactive={interactive}>
      <CardContent>
        <div className="mb-2 flex items-center gap-1.5">
          <h3 className="text-sm font-medium text-foreground">{title}</h3>
          {titleAction}
        </div>
        {children}
      </CardContent>
    </Card>
  );
}
