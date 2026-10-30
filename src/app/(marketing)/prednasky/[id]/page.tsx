import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CalendarDays, Mic, MapPin, Ticket } from "lucide-react";

import { JsonLd } from "@/components/site/json-ld";
import { LectureRegistrationPanel } from "@/components/site/lecture-registration-panel";
import { FeatureList, PageHero, Section } from "@/components/site/page-section";
import { getOptionalCurrentClient } from "@/lib/auth/get-current-client";
import { formatLectureWhen } from "@/lib/date";
import {
  formatLecturePrice,
  getMyLectureRegistration,
  getPublishedLectureById,
} from "@/lib/db/queries/lectures";
import { paymentQrDataUrl } from "@/lib/payment-qr";
import { breadcrumbJsonLd, lectureJsonLd } from "@/lib/structured-data";

const TYPE_LABEL = {
  prednaska: "Přednáška",
  workshop: "Workshop",
} as const;

export async function generateMetadata({
  params,
}: PageProps<"/prednasky/[id]">): Promise<Metadata> {
  const { id } = await params;
  const lecture = await getPublishedLectureById(id);
  if (!lecture) return {};

  return {
    title: lecture.title,
    description:
      lecture.description ?? `${TYPE_LABEL[lecture.type]}, ${lecture.location}`,
    alternates: { canonical: `/prednasky/${lecture.id}` },
    // Replaces the site-wide photo with the lecture's own when it has one.
    // Repeats locale/siteName: a page-level openGraph object replaces the
    // root layout's instead of merging with it.
    ...(lecture.imageUrl
      ? {
          openGraph: {
            type: "website",
            locale: "cs_CZ",
            siteName: "Martin Pavlovský",
            images: [{ url: lecture.imageUrl, alt: lecture.title }],
          },
        }
      : {}),
  };
}

// Full-info + registration page for one lecture/workshop — what used to be
// a dialog triggered straight from the homepage's card grid (LectureCard)
// now lives here instead, at a linkable URL, with room for the date/place/
// price detail a card can't fit and, for a paid lecture, a way to actually
// pay (see LectureRegistrationPanel). Reachable signed out; doesn't require
// the lecture to still be upcoming (a shared link shouldn't 404 once the
// event starts — the panel just shows registration as closed instead).
export default async function LecturePage({
  params,
}: PageProps<"/prednasky/[id]">) {
  const { id } = await params;
  const lecture = await getPublishedLectureById(id);
  if (!lecture) notFound();

  const client = await getOptionalCurrentClient();
  const registration = client
    ? await getMyLectureRegistration(lecture.id, client.id)
    : null;

  const registrationClosed = lecture.startsAt.getTime() <= new Date().getTime();

  // Same server-rendered QR every other service's payment sheet uses (see
  // ClientPaymentsSection) — only when there's actually something to show:
  // registered, paid lecture, logged in, not already settled.
  const qrDataUrl =
    client && registration && !registration.paidAt && lecture.priceCents !== null
      ? await paymentQrDataUrl({
          amountCents: lecture.priceCents,
          message: `${client.name} - ${lecture.title}`,
        })
      : null;

  return (
    <>
      <JsonLd
        data={[
          lectureJsonLd(lecture),
          breadcrumbJsonLd([
            { name: lecture.title, path: `/prednasky/${lecture.id}` },
          ]),
        ]}
      />
      <PageHero
        eyebrow={TYPE_LABEL[lecture.type]}
        title={lecture.title}
        lead={lecture.description}
      />

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_22rem] lg:items-stretch">
          {/* aspect-[3/2] is only a fallback for the stacked mobile layout —
              at lg+ the grid row's height is driven entirely by the info
              card (lg:items-stretch), and this stretches to match it
              (lg:aspect-auto lg:h-full) instead of keeping its own ratio. */}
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

          <div className="flex flex-col gap-6 rounded-2xl bg-card p-6">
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
              isLoggedIn={!!client}
              initialRegistered={!!registration}
              initialPaid={!!registration?.paidAt}
              registrationClosed={registrationClosed}
              qrDataUrl={qrDataUrl}
            />
          </div>
        </div>
      </Section>

      {lecture.takeaways.length > 0 && (
        <Section eyebrow="Náplň" title="Co si z toho odneseš?">
          <FeatureList items={lecture.takeaways} className="grid max-w-none sm:grid-cols-2" />
        </Section>
      )}
    </>
  );
}
