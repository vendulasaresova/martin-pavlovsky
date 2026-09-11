import { Card, CardContent } from "@/components/ui/card";

export function ChartCard({
  title,
  titleAction,
  children,
}: {
  title: string;
  // e.g. an "i" info button next to the title — optional, most charts don't
  // need one.
  titleAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="rounded-2xl">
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
