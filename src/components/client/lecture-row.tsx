import Image from "next/image";
import { CheckCircle2, GraduationCap } from "lucide-react";

import { LectureRegisterButton } from "@/components/client/lecture-register-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatLecturePrice, type Lecture } from "@/lib/db/queries/lectures";
import { formatLectureWhen } from "@/lib/date";

const TYPE_LABEL: Record<Lecture["type"], string> = {
  prednaska: "Přednáška",
  workshop: "Workshop",
};

// Same leading-thumbnail role EventRow's icon chip plays for calendar
// events — falls back to a plain icon chip when the lecture has no
// imageUrl, same as SERVICE_ICONS' `?? Dumbbell` fallback pattern.
function LectureThumb({ lecture }: { lecture: Lecture }) {
  return (
    <div className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-chip text-chip-foreground">
      {lecture.imageUrl ? (
        <Image src={lecture.imageUrl} alt={lecture.title} fill sizes="48px" className="object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <GraduationCap className="size-4" strokeWidth={1.5} />
        </div>
      )}
    </div>
  );
}

// Full list row for /client/prednasky. The dashboard's own "next lecture"
// widget uses the bigger photo-forward NextLectureCard instead (see
// next-lecture-card.tsx), not this.
export function LectureRow({
  lecture,
  isRegistered,
}: {
  lecture: Lecture;
  isRegistered?: boolean;
}) {
  return (
    <Card className="rounded-2xl">
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <LectureThumb lecture={lecture} />
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-foreground">{lecture.title}</span>
              <Badge variant="outline">{TYPE_LABEL[lecture.type]}</Badge>
            </div>
            <span className="text-xs text-muted-foreground">
              {formatLectureWhen(lecture.startsAt, lecture.endsAt)} · {lecture.location}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm font-medium tabular-nums text-foreground">
            {formatLecturePrice(lecture.priceCents)}
          </span>
          {isRegistered !== undefined &&
            (isRegistered ? (
              <Badge variant="wine">
                <CheckCircle2 className="size-3.5" strokeWidth={1.75} />
                Přihlášeno
              </Badge>
            ) : (
              <LectureRegisterButton lectureId={lecture.id} />
            ))}
        </div>
      </CardContent>
    </Card>
  );
}
