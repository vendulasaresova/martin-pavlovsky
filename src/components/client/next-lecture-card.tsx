import { CheckCircle2 } from "lucide-react";

import { LectureRegisterButton } from "@/components/client/lecture-register-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatCzechTime } from "@/lib/date";
import { formatLecturePrice, type Lecture } from "@/lib/db/queries/lectures";

const TYPE_LABEL: Record<Lecture["type"], string> = {
  prednaska: "Přednáška",
  workshop: "Workshop",
};

const MONTHS_SHORT = [
  "led", "úno", "bře", "dub", "kvě", "čvn",
  "čvc", "srp", "zář", "říj", "lis", "pro",
];

// Dashboard's "next lecture" widget — echoes the homepage's NextLecture
// tear-off date block (components/site/next-lecture.tsx) rather than a
// photo, stacked and without location to fit this narrower sidebar spot.
// Direct register action instead of a click-through, since we already know
// who the client is here.
export function NextLectureCard({
  lecture,
  isRegistered,
}: {
  lecture: Lecture;
  isRegistered: boolean;
}) {
  return (
    <Card elevated>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-foreground py-2 text-background">
            <span className="text-xl font-medium tracking-tight tabular-nums">
              {lecture.startsAt.getDate()}
            </span>
            <span className="text-[10px] font-medium tracking-[0.14em] uppercase opacity-70">
              {MONTHS_SHORT[lecture.startsAt.getMonth()]}
            </span>
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <Badge variant="outline" className="w-fit">
              {TYPE_LABEL[lecture.type]}
            </Badge>
            <h3 className="truncate font-medium tracking-tight text-foreground">
              {lecture.title}
            </h3>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          {formatCzechTime(lecture.startsAt)}
          {lecture.endsAt && `–${formatCzechTime(lecture.endsAt)}`}
        </p>

        <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
          <span className="text-sm font-medium tabular-nums text-foreground">
            {formatLecturePrice(lecture.priceCents)}
          </span>
          {isRegistered ? (
            <Badge variant="wine">
              <CheckCircle2 className="size-3.5" strokeWidth={1.75} />
              Přihlášeno
            </Badge>
          ) : (
            <LectureRegisterButton lectureId={lecture.id} />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
