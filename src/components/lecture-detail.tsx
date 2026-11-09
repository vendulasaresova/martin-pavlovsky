import Image from "next/image";
import { CalendarDays, MapPin, Mic, Ticket } from "lucide-react";

import { LectureRegistrationPanel } from "@/components/site/lecture-registration-panel";
import { Price } from "@/design-system/atoms/price";
import { Card } from "@/design-system/molecules/card";
import { DescriptionList } from "@/design-system/molecules/description-list";
import { formatLectureWhen } from "@/lib/date";
import { formatLecturePrice } from "@/lib/db/queries/lectures";
import type { LectureDetailData } from "@/lib/lecture-detail";

// The body of a lecture's detail: the photo next to a card with when, where,
// the price and registration. One component for the public page and the
// client zone; each page keeps its own header (web hero vs PageHeader) and
// its own "Co si z toho odneseš?" block, since those follow the zone's frame.
export function LectureDetail({
  data: { lecture, registration, registrationClosed, qrDataUrl },
  isLoggedIn,
}: {
  data: LectureDetailData;
  isLoggedIn: boolean;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-stretch">
      {/* aspect-[3/2] only for the stacked phone layout; from lg the row's
          height comes from the info card and the photo stretches to it. */}
      <div className="relative aspect-[3/2] w-full overflow-hidden rounded-card bg-muted lg:aspect-auto lg:h-full">
        {lecture.imageUrl ? (
          <Image
            src={lecture.imageUrl}
            alt={lecture.title}
            fill
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="object-cover"
            priority
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Mic className="size-16 text-muted-foreground/30" strokeWidth={1.25} />
          </div>
        )}
      </div>

      <Card className="gap-6 p-6">
        <DescriptionList
          layout="icon"
          items={[
            { label: "Kdy", icon: <CalendarDays />, value: formatLectureWhen(lecture.startsAt, lecture.endsAt) },
            { label: "Kde", icon: <MapPin />, value: lecture.location },
            { label: "Cena", icon: <Ticket />, value: <Price>{formatLecturePrice(lecture.priceCents)}</Price> },
          ]}
        />

        <LectureRegistrationPanel
          lectureId={lecture.id}
          lectureTitle={lecture.title}
          isPaidLecture={lecture.priceCents !== null}
          priceCents={lecture.priceCents}
          isLoggedIn={isLoggedIn}
          initialRegistered={!!registration}
          initialPaid={!!registration?.paidAt}
          registrationClosed={registrationClosed}
          qrDataUrl={qrDataUrl}
        />
      </Card>
    </div>
  );
}
