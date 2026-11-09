import { Badge } from "@/design-system/atoms/badge";
import { ListItem } from "@/design-system/molecules/list-item";
import { formatLectureWhen } from "@/lib/date";
import { formatLecturePrice } from "@/lib/db/queries/lectures";
import { LECTURE_TYPE_LABEL, type LectureType } from "@/lib/lecture-labels";
import { Price } from "@/design-system/atoms/price";

// One lecture or workshop in an admin list (the Přednášky page, the
// dashboard's "Nadcházející přednášky"): what, when and where, how many
// signed up and the price, opening its detail.
export function LectureListItem({
  lecture,
  registrations,
}: {
  lecture: {
    id: string;
    title: string;
    type: LectureType;
    isPublished: boolean;
    startsAt: Date;
    endsAt: Date | null;
    location: string;
    priceCents: number | null;
  };
  registrations: number;
}) {
  return (
    <ListItem
      href={`/admin/lectures/${lecture.id}`}
      title={lecture.title}
      meta={
        <>
          <Badge variant="outline">{LECTURE_TYPE_LABEL[lecture.type]}</Badge>
          {!lecture.isPublished && <Badge variant="muted">Koncept</Badge>}
        </>
      }
      description={`${formatLectureWhen(lecture.startsAt, lecture.endsAt)} · ${lecture.location}`}
      trailing={
        <>
          <span className="text-sm text-muted-foreground">{registrations} přihlášeno</span>
          <Price size="sm">{formatLecturePrice(lecture.priceCents)}</Price>
        </>
      }
    />
  );
}
