import { LectureCard } from "@/components/lecture-card";
import { LecturesGrid } from "@/components/site/lectures-grid";
import type { Lecture } from "@/lib/db/queries/lectures";

// Homepage "upcoming lectures" section — every lecture gets the same
// photo-forward LectureCard, so there's one visual language instead of a
// separate "featured" treatment for just the soonest one. Stays a plain
// (server) component and hands the rendered cards to LecturesGrid, which
// owns the "show more" interactivity — keeps LectureCard's server-only
// data-module import (formatLecturePrice) out of the client bundle.
export function NextLecture({ lectures }: { lectures: Lecture[] }) {
  if (lectures.length === 0) return null;

  return (
    <LecturesGrid
      cards={lectures.map((lecture) => (
        <LectureCard
          key={lecture.id}
          lecture={lecture}
          href={`/prednasky/${lecture.id}`}
        />
      ))}
    />
  );
}
