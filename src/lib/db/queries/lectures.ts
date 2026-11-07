import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/price";

export type Lecture = {
  id: string;
  type: "prednaska" | "workshop";
  title: string;
  location: string;
  description: string | null;
  takeaways: string[];
  startsAt: Date;
  endsAt: Date | null;
  priceCents: number | null;
  imageUrl: string | null;
  isPublished: boolean;
};

const LECTURE_COLUMNS = `id, type, title, location, description, takeaways,
   startsAt:starts_at, endsAt:ends_at, priceCents:price_cents,
   imageUrl:image_url, isPublished:is_published`;

type LectureRow = {
  id: string;
  type: "prednaska" | "workshop";
  title: string;
  location: string;
  description: string | null;
  takeaways: string[];
  startsAt: string;
  endsAt: string | null;
  priceCents: number | null;
  imageUrl: string | null;
  isPublished: boolean;
};

function mapLecture(row: LectureRow): Lecture {
  return {
    ...row,
    startsAt: new Date(row.startsAt),
    endsAt: row.endsAt ? new Date(row.endsAt) : null,
  };
}

// "Zdarma" for events with no price set — same nullable-price convention as
// client_service_assignments.priceCents, just without a currency column to
// go with it (lectures never snapshot a price from anywhere else, so
// there's nothing to keep it in sync with — always Kč).
export function formatLecturePrice(priceCents: number | null) {
  return priceCents === null ? "Zdarma" : formatPrice(priceCents);
}

// Admin-only — every one of the provider's own lectures, drafts included.
// RLS (lectures_select_provider) already scopes this, the explicit
// .eq("provider_id", ...) below just matches the rest of this codebase's
// convention of not relying on RLS alone (see getClientWithAssignments).
export async function getLecturesForProvider(
  providerId: string
): Promise<Lecture[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("lectures")
    .select(LECTURE_COLUMNS)
    .eq("provider_id", providerId)
    .order("starts_at", { ascending: true })
    .returns<LectureRow[]>();

  if (error) throw error;
  return (data ?? []).map(mapLecture);
}

export async function getLectureById(
  id: string,
  providerId: string
): Promise<Lecture | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("lectures")
    .select(LECTURE_COLUMNS)
    .eq("id", id)
    .eq("provider_id", providerId)
    .maybeSingle()
    .returns<LectureRow | null>();

  if (error) throw error;
  return data ? mapLecture(data) : null;
}

// Public lecture detail page (/prednasky/[id]) — one published lecture,
// reachable signed out (same RLS grant getPublishedUpcomingLectures relies
// on). Doesn't check startsAt: an already-started lecture still renders
// (registration just shows as closed, see register_for_lecture's own
// "registration closed" check), so a shared link doesn't 404 the moment the
// event starts.
export async function getPublishedLectureById(
  id: string
): Promise<Lecture | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("lectures")
    .select(LECTURE_COLUMNS)
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle()
    .returns<LectureRow | null>();

  if (error) throw error;
  return data ? mapLecture(data) : null;
}

// Public + client zone — only published, upcoming lectures. Works signed
// out too (RLS lectures_select_published grants anon SELECT where
// is_published = true — the one table in this schema anon can read
// directly, see schema.ts).
export async function getPublishedUpcomingLectures(): Promise<Lecture[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("lectures")
    .select(LECTURE_COLUMNS)
    .eq("is_published", true)
    .gte("starts_at", new Date().toISOString())
    .order("starts_at", { ascending: true })
    .returns<LectureRow[]>();

  if (error) throw error;
  return (data ?? []).map(mapLecture);
}

// Public lecture detail page — the current client's own registration (if
// any) for this one lecture, paid status included. Returns null both when
// signed out and when signed in but not registered; the page can't tell
// those apart from this alone and doesn't need to.
export async function getMyLectureRegistration(
  lectureId: string,
  clientId: string
): Promise<{ paidAt: string | null } | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("lecture_registrations")
    .select("paidAt:paid_at")
    .eq("lecture_id", lectureId)
    .eq("client_id", clientId)
    .maybeSingle<{ paidAt: string | null }>();

  if (error) throw error;
  return data;
}

// Client zone — which of the client's own lectures they're already
// registered for (RLS lecture_registrations_select_client scopes this to
// the calling client). A Set for cheap `.has(lecture.id)` lookups when
// rendering a list.
export async function getClientRegisteredLectureIds(
  clientId: string
): Promise<Set<string>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("lecture_registrations")
    .select("lectureId:lecture_id")
    .eq("client_id", clientId)
    .returns<{ lectureId: string }[]>();

  if (error) throw error;
  return new Set((data ?? []).map((row) => row.lectureId));
}

// Admin list page — how many people signed up for each lecture, keyed by
// lecture id. RLS (lecture_registrations_select_provider) already scopes
// this to the provider's own lectures.
export async function getRegistrationCountsForLectures(
  lectureIds: string[]
): Promise<Map<string, number>> {
  if (lectureIds.length === 0) return new Map();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("lecture_registrations")
    .select("lectureId:lecture_id")
    .in("lecture_id", lectureIds)
    .returns<{ lectureId: string }[]>();

  if (error) throw error;

  const counts = new Map<string, number>();
  for (const row of data ?? []) {
    counts.set(row.lectureId, (counts.get(row.lectureId) ?? 0) + 1);
  }
  return counts;
}

// Admin edit page — who specifically signed up for one lecture. paidAt
// mirrors client_service_assignments.paidAt for a paid lecture (null for a
// free one, where the admin payment UI never shows at all).
export type LectureRegistration = {
  registrationId: string;
  clientId: string;
  name: string;
  email: string;
  phone: string | null;
  registeredAt: string;
  paidAt: string | null;
};

export async function getRegistrationsForLecture(
  lectureId: string
): Promise<LectureRegistration[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("lecture_registrations")
    .select(
      "id, registeredAt:created_at, paidAt:paid_at, client:clients ( id, name, email, phone )"
    )
    .eq("lecture_id", lectureId)
    .order("created_at", { ascending: true })
    .returns<
      {
        id: string;
        registeredAt: string;
        paidAt: string | null;
        client: { id: string; name: string; email: string; phone: string | null } | null;
      }[]
    >();

  if (error) throw error;
  return (data ?? [])
    .filter((row) => row.client !== null)
    .map((row) => ({
      registrationId: row.id,
      clientId: row.client!.id,
      name: row.client!.name,
      email: row.client!.email,
      phone: row.client!.phone,
      registeredAt: row.registeredAt,
      paidAt: row.paidAt,
    }));
}
