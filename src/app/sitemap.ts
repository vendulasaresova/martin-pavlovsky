import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/constants";
import { getPublishedUpcomingLectures } from "@/lib/db/queries/lectures";
import { SERVICES_CONTENT } from "@/lib/services-content";

// Public pages only — admin, client zone and login are noindex and blocked
// in robots.ts. Lectures come from the DB; a DB hiccup just drops them from
// this one response instead of failing the whole sitemap.
// The lecture query goes through the cookie-aware Supabase server client,
// so this can't be prerendered at build time; render per request instead
// (it's tiny, and always lists the current lectures).
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const page = (
    path: string,
    priority: number,
    changeFrequency: "weekly" | "monthly" | "yearly" = "monthly"
  ) => ({ url: `${SITE_URL}${path}`, priority, changeFrequency });

  const lectures = await getPublishedUpcomingLectures().catch((error) => {
    console.error("sitemap: getPublishedUpcomingLectures failed:", error);
    return [];
  });

  return [
    page("", 1, "weekly"),
    page("/sluzby", 0.9),
    ...SERVICES_CONTENT.map((service) => page(`/sluzby/${service.id}`, 0.9)),
    page("/cenik", 0.8),
    page("/rezervace", 0.8),
    page("/poukazky", 0.7),
    page("/o-mne", 0.7),
    page("/jak-to-probiha", 0.6),
    page("/caste-dotazy", 0.6),
    ...lectures.map((lecture) => page(`/prednasky/${lecture.id}`, 0.6, "weekly")),
    page("/cookies", 0.2, "yearly"),
  ];
}
