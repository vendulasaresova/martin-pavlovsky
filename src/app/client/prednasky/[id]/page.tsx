import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, MapPin, Mic, Ticket } from "lucide-react";

import { LectureRegistrationPanel } from "@/components/site/lecture-registration-panel";
import { FeatureList } from "@/components/site/page-section";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { formatLectureWhen } from "@/lib/date";
import {
  formatLecturePrice,
  getMyLectureRegistration,
  getPublishedLectureById,
} from "@/lib/db/queries/lectures";
import { paymentQrDataUrl } from "@/lib/payment-qr";

const TYPE_LABEL = {
  prednaska: "Přednáška",
  workshop: "Workshop",
} as const;

// Client-zone twin of the public /prednasky/[id] page — same photo + info
// panel + registration layout, just under the client zone's own header
// convention (back-link, plain h1) instead of the marketing site's
// PageHero/Section chrome. The client is always signed in here, so
// LectureRegistrationPanel is reused as-is with isLoggedIn pinned to true —
// it already carries the one-click-register + mock-payment logic the
// public page uses for a logged-in visitor.
export default async function ClientLecturePage({
  params,
}: PageProps<"/client/prednasky/[id]">) {
  const client = await getCurrentClient();
  const { id } = await params;

  const lecture = await getPublishedLectureById(id);
  if (!lecture) notFound();

  const registration = await getMyLectureRegistration(lecture.id, client.id);
  const registrationClosed = lecture.startsAt.getTime() <= new Date().getTime();

  const qrDataUrl =
    registration && !registration.paidAt && lecture.priceCents !== null
      ? await paymentQrDataUrl({
          amountCents: lecture.priceCents,
          message: `${client.name} - ${lecture.title}`,
        })
      : null;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-6 sm:py-10">
      <Link
        href="/client/prednasky"
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Přednášky a workshopy
      </Link>

      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium text-muted-foreground">
          {TYPE_LABEL[lecture.type]}
        </span>
        <h1 className="text-2xl font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
          {lecture.title}
        </h1>
        {lecture.description && (
          <p className="text-sm text-pretty text-muted-foreground">
            {lecture.description}
          </p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-stretch">
        <div className="relative aspect-[3/2] w-full overflow-hidden rounded-2xl bg-muted lg:aspect-auto lg:h-full">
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
              <Mic
                className="size-16 text-muted-foreground/30"
                strokeWidth={1.25}
              />
            </div>
          )}
        </div>

        <Card elevated>
          <CardContent className="flex flex-col gap-6">
            <dl className="flex flex-col gap-3 text-sm">
              <div className="flex items-center gap-2.5">
                <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
                <dd>{formatLectureWhen(lecture.startsAt, lecture.endsAt)}</dd>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="size-4 shrink-0 text-muted-foreground" />
                <dd>{lecture.location}</dd>
              </div>
              <div className="flex items-center gap-2.5">
                <Ticket className="size-4 shrink-0 text-muted-foreground" />
                <dd className="font-medium">
                  {formatLecturePrice(lecture.priceCents)}
                </dd>
              </div>
            </dl>

            <LectureRegistrationPanel
              lectureId={lecture.id}
              lectureTitle={lecture.title}
              isPaidLecture={lecture.priceCents !== null}
              priceCents={lecture.priceCents}
              isLoggedIn
              initialRegistered={!!registration}
              initialPaid={!!registration?.paidAt}
              registrationClosed={registrationClosed}
              qrDataUrl={qrDataUrl}
            />
          </CardContent>
        </Card>
      </div>

      {lecture.takeaways.length > 0 && (
        <Card elevated>
          <CardContent className="flex flex-col gap-4">
            <h2 className="text-lg font-medium tracking-tight text-foreground">
              Co si z toho odneseš?
            </h2>
            <FeatureList
              items={lecture.takeaways}
              className="grid max-w-none gap-3 sm:grid-cols-2"
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
