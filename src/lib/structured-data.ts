import { SITE_URL } from "@/lib/constants";
import type { Lecture } from "@/lib/db/queries/lectures";
import type { ServiceContent } from "@/lib/services-content";

// schema.org JSON-LD for Google (rendered via components/site/json-ld.tsx).
// Addresses are deliberately city-level only for now — exact street
// addresses / IČO get added once Martin has them.
const PERSON_ID = `${SITE_URL}/#martin`;
const BUSINESS_ID = `${SITE_URL}/#business`;

// Profiles elsewhere that are the same person/business — lets Google tie
// the site to the Maps listing. Add Instagram etc. here as they come.
const SAME_AS: string[] = [
  // Google Business Profile (Firemní profil Google)
  "https://share.google/hI6iRmTB1syTs76Ui",
];

const BRNO = {
  "@type": "City",
  name: "Brno",
} as const;

export function businessJsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Person",
      "@id": PERSON_ID,
      name: "Martin Pavlovský",
      url: SITE_URL,
      image: `${SITE_URL}/photo-portrait.jpg`,
      jobTitle: ["Výživový poradce", "Kondiční trenér", "Masér"],
      worksFor: { "@id": BUSINESS_ID },
      ...(SAME_AS.length ? { sameAs: SAME_AS } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "ProfessionalService",
      "@id": BUSINESS_ID,
      name: "Martin Pavlovský: výživa, trénink a masáže",
      description:
        "Výživové poradenství, kondiční trénink a sportovní masáže v Brně i online.",
      url: SITE_URL,
      image: `${SITE_URL}/photo-trainer.jpg`,
      telephone: "+420777433587",
      email: "martinpavlovsky@email.cz",
      priceRange: "500 Kč až 2 990 Kč",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Brno",
        addressCountry: "CZ",
      },
      areaServed: [BRNO, { "@type": "Country", name: "Česko" }],
      founder: { "@id": PERSON_ID },
      ...(SAME_AS.length ? { sameAs: SAME_AS } : {}),
    },
  ];
}

// "2 990 Kč" → 2990; null when the label isn't a plain amount.
function priceAmount(label: string): number | null {
  const digits = label.replace(/[^\d]/g, "");
  return digits ? Number(digits) : null;
}

export function serviceJsonLd(service: ServiceContent) {
  const amount = priceAmount(service.price);
  const url = `${SITE_URL}/sluzby/${service.id}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: service.seoTitle,
      description: service.seoDescription,
      url,
      provider: { "@id": BUSINESS_ID },
      areaServed:
        service.id === "vyziva"
          ? [BRNO, { "@type": "Country", name: "Česko" }]
          : BRNO,
      ...(amount !== null
        ? {
            offers: {
              "@type": "Offer",
              price: amount,
              priceCurrency: "CZK",
              url,
            },
          }
        : {}),
    },
    breadcrumbJsonLd([
      { name: "Služby", path: "/sluzby" },
      { name: service.name, path: `/sluzby/${service.id}` },
    ]),
  ];
}

export function lectureJsonLd(lecture: Lecture) {
  const url = `${SITE_URL}/prednasky/${lecture.id}`;
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: lecture.title,
    ...(lecture.description ? { description: lecture.description } : {}),
    startDate: lecture.startsAt.toISOString(),
    ...(lecture.endsAt ? { endDate: lecture.endsAt.toISOString() } : {}),
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    location: {
      "@type": "Place",
      name: lecture.location,
      address: {
        "@type": "PostalAddress",
        streetAddress: lecture.location,
        addressCountry: "CZ",
      },
    },
    ...(lecture.imageUrl ? { image: [lecture.imageUrl] } : {}),
    organizer: { "@id": PERSON_ID, name: "Martin Pavlovský", url: SITE_URL },
    performer: { "@type": "Person", name: "Martin Pavlovský" },
    offers: {
      "@type": "Offer",
      price: (lecture.priceCents ?? 0) / 100,
      priceCurrency: "CZK",
      url,
      availability: "https://schema.org/InStock",
    },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Úvod", path: "/" }, ...items].map(
      (item, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: item.name,
        item: `${SITE_URL}${item.path === "/" ? "" : item.path}`,
      })
    ),
  };
}
