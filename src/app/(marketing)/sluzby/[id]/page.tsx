import { existsSync } from "node:fs";
import path from "node:path";

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Faq } from "@/components/site/faq";
import { ServiceOffers } from "@/components/site/service-offers";
import { JsonLd } from "@/components/site/json-ld";
import { PageHero, Section } from "@/components/site/page-section";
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

const OFFERS_TITLE: Record<string, string> = {
  vyziva: "Od jednoho plánu po celou spolupráci.",
  trenink: "Se mnou v gymu, nebo sám podle plánu.",
  masaz: "Tři délky, klasická, nebo sportovní.",
};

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
  const sampleExists = (href?: string) =>
    !!href && existsSync(path.join(process.cwd(), "public", href));
  const catalog = (service.catalog ?? []).map((item) =>
    item.kind === "offer" && !sampleExists(item.sampleHref)
      ? { ...item, sampleHref: undefined }
      : item
  );

  const faqItems = FAQ_CONTENT.filter((item) => item.services.includes(service.id));

  return (
    <>
      <JsonLd data={serviceJsonLd(service)} />
      <PageHero eyebrow="Služba" title={service.name} lead={service.intro} />

      <Section
        eyebrow="Co nabízím"
        title={OFFERS_TITLE[service.id]}
        description={service.detailFormat ?? service.format}
      >
        <ServiceOffers
          catalog={catalog}
          bookingHref={service.bookingHref ?? "/rezervace"}
          ctaLabel={service.bookingHref ? "Objednat masáž" : "Domluvit úvodní setkání"}
        />
      </Section>

      <Section eyebrow="Časté dotazy" title={FAQ_TITLE[service.id]}>
        <Faq items={faqItems} />
      </Section>
    </>
  );
}
