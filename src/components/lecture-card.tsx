import Link from "next/link";
import Image from "next/image";
import { CalendarDays, CheckCircle2, MapPin, Mic, Ticket } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatLectureWhen } from "@/lib/date";
import { formatLecturePrice, type Lecture } from "@/lib/db/queries/lectures";

const TYPE_LABEL: Record<Lecture["type"], string> = {
  prednaska: "Přednáška",
  workshop: "Workshop",
};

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
    <Card className="flex h-full flex-col overflow-hidden" elevated>
      {/* Bleeds out of Card's own py-4 *top* padding only (-mt-4, same trick
          DialogFooter uses to touch the popup edges) — Card has no
          horizontal padding of its own (that's CardContent's px-4 below),
          so this is already flush left/right and needs no -mx. This div's
          rounded-t-2xl matches Card's own rounded-2xl for a clean corner. */}
      <div className="relative -mt-4 aspect-[3/2] w-full shrink-0 overflow-hidden rounded-t-2xl bg-muted">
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
          {TYPE_LABEL[lecture.type]}
        </Badge>
        {isRegistered && (
          <Badge variant="wine" className="absolute top-3 right-3">
            <CheckCircle2 className="size-3.5" strokeWidth={1.75} />
            Přihlášeno
          </Badge>
        )}
      </div>

      <CardContent className="flex flex-1 flex-col gap-3">
        <h3 className="text-lg leading-snug font-semibold tracking-tight text-balance text-foreground">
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
            {formatLecturePrice(lecture.priceCents)}
          </span>
        </div>

        {lecture.description && (
          <p className="line-clamp-3 text-sm text-muted-foreground">
            {lecture.description}
          </p>
        )}

        <div className="mt-auto pt-1">
          <Button
            size="xl"
            className="w-full"
            variant={isRegistered ? "outline" : "default"}
            nativeButton={false}
            render={<Link href={href} />}
          >
            {isRegistered ? "Zobrazit detail" : "Zjistit více a zaregistrovat se"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
