import { CalendarDays, MapPin, Users } from "lucide-react";

import { LectureRegistrationDialog } from "@/components/lecture-registration-dialog";
import { Badge } from "@/components/ui/badge";
import { formatLectureWhen } from "@/lib/date";
import { formatLecturePrice, type Lecture } from "@/lib/db/queries/lectures";
import { cn } from "@/lib/utils";

const TYPE_LABEL: Record<Lecture["type"], string> = {
  prednaska: "Přednáška",
  workshop: "Workshop",
};

const MONTHS_SHORT = [
  "led",
  "úno",
  "bře",
  "dub",
  "kvě",
  "čvn",
  "čvc",
  "srp",
  "zář",
  "říj",
  "lis",
  "pro",
];

// Homepage "next lecture" block. The featured card leads with a calendar
// tear-off date so it reads as an event at a glance; the rest of the
// upcoming dates sit under it as a quiet list.
//
// `spotsLeft` isn't in the schema yet — lectures have no capacity column
// and lecture_registrations is provider-only under RLS, so a public
// visitor can't be shown a real remaining-seats count. Until a capacity
// field + public count exist, the card just states that capacity is
// limited (honest) instead of inventing a number. If `spotsLeft` gets
// wired later, this renders it automatically.
export function NextLecture({
  lectures,
  spotsLeft,
}: {
  lectures: Lecture[];
  spotsLeft?: Record<string, number>;
}) {
  if (lectures.length === 0) return null;

  const [next, ...rest] = lectures;
  const left = spotsLeft?.[next.id];

  return (
    <div className="flex flex-col gap-4">
      <article className="flex flex-col overflow-hidden rounded-3xl bg-card ring-1 ring-foreground/10 sm:flex-row">
        <div className="flex shrink-0 items-center justify-center gap-3 bg-foreground px-6 py-5 text-background sm:w-32 sm:flex-col sm:gap-0 sm:py-8">
          <span className="text-4xl font-medium tracking-tight tabular-nums">
            {next.startsAt.getDate()}
          </span>
          <span className="text-xs font-medium tracking-[0.14em] uppercase opacity-70">
            {MONTHS_SHORT[next.startsAt.getMonth()]}
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-2.5 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="wine">{TYPE_LABEL[next.type]}</Badge>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 text-xs",
                left !== undefined && left <= 3
                  ? "font-medium text-wine"
                  : "text-muted-foreground"
              )}
            >
              <Users className="size-3.5" />
              {left === undefined
                ? "Omezená kapacita"
                : left <= 0
                  ? "Obsazeno — přidám tě na čekačku"
                  : `Zbývá ${left} ${left === 1 ? "místo" : left <= 4 ? "místa" : "míst"}`}
            </span>
          </div>

          <h3 className="text-xl font-medium tracking-tight text-balance">
            {next.title}
          </h3>

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-4 shrink-0" />
              {formatLectureWhen(next.startsAt, next.endsAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4 shrink-0" />
              {next.location}
            </span>
          </div>
        </div>

        <div className="flex flex-row items-center justify-between gap-3 border-t border-border/60 p-6 sm:w-52 sm:flex-col sm:items-stretch sm:justify-center sm:border-t-0 sm:border-l sm:p-8">
          <span className="text-sm font-medium">
            {formatLecturePrice(next.priceCents)}
          </span>
          <LectureRegistrationDialog
            lectureId={next.id}
            lectureTitle={next.title}
          />
        </div>
      </article>

      {rest.length > 0 && (
        <ul className="divide-y divide-border/60 overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/10">
          {rest.map((lecture) => (
            <li
              key={lecture.id}
              className="flex items-center gap-4 px-5 py-3.5 text-sm"
            >
              <span className="w-16 shrink-0 tabular-nums text-muted-foreground">
                {lecture.startsAt.getDate()}. {MONTHS_SHORT[lecture.startsAt.getMonth()]}
              </span>
              <span className="flex-1 font-medium text-pretty">
                {lecture.title}
              </span>
              <span className="hidden shrink-0 text-muted-foreground sm:inline">
                {TYPE_LABEL[lecture.type]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
