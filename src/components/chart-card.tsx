import { Card, CardContent } from "@/components/ui/card";

export function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="rounded-2xl">
      <CardContent>
        <h3 className="mb-2 text-sm font-medium text-foreground">{title}</h3>
        {children}
      </CardContent>
    </Card>
  );
}
