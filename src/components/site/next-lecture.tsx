import { LectureCard } from "@/components/lecture-card";
import type { Lecture } from "@/lib/db/queries/lectures";

// Homepage "upcoming lectures" grid — every lecture gets the same
// photo-forward LectureCard, so there's one visual language instead of a
// separate "featured" treatment for just the soonest one.
export function NextLecture({ lectures }: { lectures: Lecture[] }) {
  if (lectures.length === 0) return null;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {lectures.map((lecture) => (
        <LectureCard key={lecture.id} lecture={lecture} />
      ))}
    </div>
  );
}
