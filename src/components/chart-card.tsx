import { Card, CardContent } from "@/components/ui/card";

export function ChartCard({
  title,
  titleAction,
  children,
  // Most charts here are just a static display — only one (the InBody
  // radar's "Srovnání" card, click-to-zoom into a legend dialog) is itself
  // a click target, so that's the one call site that opts into the
  // shadow + hover-lift instead of every ChartCard getting it by default.
  interactive = false,
}: {
  title: string;
  // e.g. an "i" info button next to the title — optional, most charts don't
  // need one.
  titleAction?: React.ReactNode;
  children: React.ReactNode;
  interactive?: boolean;
}) {
  return (
    <Card elevated interactive={interactive}>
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
