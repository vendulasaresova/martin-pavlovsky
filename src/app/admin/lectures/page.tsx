import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import {
  formatLecturePrice,
  getLecturesForProvider,
  getRegistrationCountsForLectures,
} from "@/lib/db/queries/lectures";
import { formatLectureWhen } from "@/lib/date";

const TYPE_LABEL: Record<"prednaska" | "workshop", string> = {
  prednaska: "Přednáška",
  workshop: "Workshop",
};

export default async function AdminLecturesPage() {
  const provider = await getCurrentProvider();
  const lectures = await getLecturesForProvider(provider.id);
  const registrationCounts = await getRegistrationCountsForLectures(
    lectures.map((lecture) => lecture.id)
  );

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-medium tracking-tight">Přednášky a workshopy</h1>
        <Button size="sm" nativeButton={false} render={<Link href="/admin/lectures/new" />}>
          + Nová přednáška
        </Button>
      </div>

      {lectures.length === 0 ? (
        <p className="text-muted-foreground">Zatím žádná přednáška ani workshop.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {lectures.map((lecture) => (
            <Link key={lecture.id} href={`/admin/lectures/${lecture.id}`}>
              <Card elevated interactive>
                <CardContent className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{lecture.title}</span>
                      <Badge variant="outline">{TYPE_LABEL[lecture.type]}</Badge>
                      {!lecture.isPublished && <Badge variant="secondary">Koncept</Badge>}
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {formatLectureWhen(lecture.startsAt, lecture.endsAt)} · {lecture.location}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-muted-foreground">
                      {registrationCounts.get(lecture.id) ?? 0} přihlášeno
                    </span>
                    <span className="text-sm font-medium tabular-nums">
                      {formatLecturePrice(lecture.priceCents)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
