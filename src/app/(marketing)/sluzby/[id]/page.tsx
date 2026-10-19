import { existsSync } from "node:fs";
import path from "node:path";

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Faq } from "@/components/site/faq";
import { ServiceBookingSection } from "@/components/site/inline-booking-panel";
import { JsonLd } from "@/components/site/json-ld";
import { FeatureList, PageHero, Section } from "@/components/site/page-section";
import { ServiceSteps } from "@/components/site/service-steps";
import { FAQ_CONTENT } from "@/lib/faq-content";
import { getServiceContent, SERVICES_CONTENT } from "@/lib/services-content";
import { serviceJsonLd } from "@/lib/structured-data";

export function generateStaticParams() {
  return SERVICES_CONTENT.map((service) => ({ id: service.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/sluzby/[id]">): Promise<Metadata> {
  const { id } = await params;
  const service = getServiceContent(id);
  if (!service) return {};

  return {
    title: service.seoTitle,
    description: service.seoDescription,
    alternates: { canonical: `/sluzby/${service.id}` },
  };
}

const FAQ_TITLE: Record<string, string> = {
  vyziva: "Otázky k výživě.",
  trenink: "Otázky k tréninku.",
  masaz: "Otázky k masáži.",
};

// Detail page for one service — same shape as /prednasky/[id] (photo + info
// panel, then a "what's included" section below): a photo-forward overview
// card on /sluzby isn't enough room for the full breakdown, and it gives
// each service a linkable URL instead of a tab that resets on reload.
// Booking itself only ever offers the free intro call, same boundary
// /rezervace already draws — see getIntroConsultationService.
export default async function ServiceDetailPage({
  params,
}: PageProps<"/sluzby/[id]">) {
  const { id } = await params;
  const service = getServiceContent(id);
  if (!service) notFound();

  // The "Stáhnout ukázku" button only shows once the PDF actually exists in
  // public/ukazky/ — drop the file in and the button appears, no code change.
  // Checked at build time (generateStaticParams), where public/ is on disk.
  const sampleHref =
    service.sampleHref &&
    existsSync(path.join(process.cwd(), "public", service.sampleHref))
      ? service.sampleHref
      : undefined;

  const faqItems = FAQ_CONTENT.filter((item) => item.services.includes(service.id));

  return (
    <>
      <JsonLd data={serviceJsonLd(service)} />
      <PageHero eyebrow="Služba" title={service.name} lead={service.intro} />

      <Section>
        <ServiceBookingSection
          image={service.image}
          gallery={service.gallery}
          placeholderIcon={
            <service.icon className="size-10 text-muted-foreground/30" strokeWidth={1.25} />
          }
          name={service.name}
          price={service.price}
          unit={service.unit}
          format={service.detailFormat ?? service.format}
          ctaLabel={service.ctaLabel}
          bookingHref={service.bookingHref}
          sampleHref={sampleHref}
          includes={service.includes}
        />
      </Section>

      <Section eyebrow="Jak to probíhá" title="Co si pod tím představit.">
        <div className="grid gap-10 lg:grid-cols-3 lg:gap-16">
          <div className="flex flex-col gap-3">
            <h3 className="font-medium">Ve zkratce</h3>
            <FeatureList items={service.highlights} className="text-sm" />
          </div>
          <div className="lg:col-span-2">
            <ServiceSteps steps={service.steps} />
          </div>
        </div>
      </Section>

      <Section eyebrow="Časté dotazy" title={FAQ_TITLE[service.id]}>
        <Faq items={faqItems} />
      </Section>
    </>
  );
}
