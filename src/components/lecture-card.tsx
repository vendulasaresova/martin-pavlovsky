import Image from "next/image";
import { CalendarDays, MapPin, Mic, Ticket } from "lucide-react";

import { Badge } from "@/design-system/atoms/badge";
import { Card, CardContent } from "@/design-system/molecules/card";
import { formatLectureWhen } from "@/lib/date";
import { formatLecturePrice, type Lecture } from "@/lib/db/queries/lectures";
import { LinkButton } from "@/design-system/atoms/link-button";
import { LECTURE_TYPE_LABEL } from "@/lib/lecture-labels";
import { Price } from "@/design-system/atoms/price";
import { StatusBadge } from "@/design-system/molecules/status-badge";


// Photo-forward card for the public "Přednášky a workshopy" grid — a role
// pill sits over the photo's bottom-left corner, date/place/price follow as
// a plain icon list, then the description and the register CTA. Falls back
// to a centered mic icon when the lecture has no photo yet. Shared with the
// client zone's own listing (/client/prednasky) — `href` picks which detail
// route the card links to, `isRegistered` (client zone only) swaps the CTA
// for a status badge instead of asking someone to register again.
export function LectureCard({
  lecture,
  href,
  isRegistered,
}: {
  lecture: Lecture;
  href: string;
  isRegistered?: boolean;
}) {
  return (
    <Card className="flex h-full flex-col overflow-hidden">
      {/* Bleeds out of Card's own py-4 *top* padding only (-mt-4, same trick
          DialogFooter uses to touch the popup edges) — Card has no
          horizontal padding of its own (that's CardContent's px-4 below),
          so this is already flush left/right and needs no -mx. This div's
          rounded-t-card matches Card's own rounded-card for a clean corner. */}
      <div className="relative -mt-4 aspect-[3/2] w-full shrink-0 overflow-hidden rounded-t-card bg-muted">
        {lecture.imageUrl ? (
          <Image
            src={lecture.imageUrl}
            alt={lecture.title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Mic className="size-10 text-muted-foreground/30" strokeWidth={1.25} />
          </div>
        )}
        <Badge className="absolute bottom-3 left-3 border-transparent bg-background/90 text-foreground backdrop-blur-sm">
          {LECTURE_TYPE_LABEL[lecture.type]}
        </Badge>
        {isRegistered && (
          <StatusBadge status="confirmed" className="absolute top-3 right-3">Přihlášeno</StatusBadge>
        )}
      </div>

      <CardContent className="flex flex-1 flex-col gap-3">
        <h3 className="text-h2 text-balance text-foreground">
          {lecture.title}
        </h3>

        <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <CalendarDays className="size-4 shrink-0" />
            {formatLectureWhen(lecture.startsAt, lecture.endsAt)}
          </span>
          <span className="inline-flex items-center gap-2">
            <MapPin className="size-4 shrink-0" />
            {lecture.location}
          </span>
          <span className="inline-flex items-center gap-2">
            <Ticket className="size-4 shrink-0" />
            <Price className="text-foreground">{formatLecturePrice(lecture.priceCents)}</Price>
          </span>
        </div>

        {lecture.description && (
          <p className="line-clamp-3 text-sm text-muted-foreground">
            {lecture.description}
          </p>
        )}

        <div className="mt-auto pt-1">
          <LinkButton
            href={href}
            size="xl"
            className="w-full"
            variant={isRegistered ? "outline" : "default"}
          >
            {isRegistered ? "Zobrazit detail" : "Zjistit více a zaregistrovat se"}
          </LinkButton>
        </div>
      </CardContent>
    </Card>
  );
}
