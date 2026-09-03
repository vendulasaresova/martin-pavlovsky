import Image from "next/image";

import { LectureRegistrationDialog } from "@/components/lecture-registration-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatLecturePrice, type Lecture } from "@/lib/db/queries/lectures";
import { formatLectureWhen } from "@/lib/date";

const TYPE_LABEL: Record<Lecture["type"], string> = {
  prednaska: "Přednáška",
  workshop: "Workshop",
};

// Photo-forward card for the public "Přednášky a workshopy" section — Tile
// (the marketing site's usual card primitive) only supports an icon, not a
// real photo, so this is a small dedicated component instead. Fixed-size
// Image (not `fill`) so the rendered <img> is the Card's literal first DOM
// child — that's what lets Card's own has-[>img:first-child] CSS shortcut
// (src/components/ui/card.tsx) round its top corners and drop the card's
// top padding for free, no extra classes needed here.
export function LectureCard({ lecture }: { lecture: Lecture }) {
  return (
    <Card className="overflow-hidden" elevated>
      {lecture.imageUrl && (
        <Image
          src={lecture.imageUrl}
          alt={lecture.title}
          width={480}
          height={288}
          className="h-48 w-full object-cover"
        />
      )}
      <CardContent className="flex flex-col gap-2">
        <Badge variant="outline" className="w-fit">
          {TYPE_LABEL[lecture.type]}
        </Badge>
        <h3 className="font-medium tracking-tight text-foreground">{lecture.title}</h3>
        <p className="text-sm text-muted-foreground">
          {formatLectureWhen(lecture.startsAt, lecture.endsAt)}
        </p>
        <p className="text-sm text-muted-foreground">{lecture.location}</p>
        <p className="text-sm font-medium text-foreground">
          {formatLecturePrice(lecture.priceCents)}
        </p>
        <LectureRegistrationDialog lectureId={lecture.id} lectureTitle={lecture.title} />
      </CardContent>
    </Card>
  );
}
