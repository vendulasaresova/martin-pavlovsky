// Plain module (no server-only imports) so both Server and Client Components can use it.
export const LECTURE_TYPE_LABEL = {
  prednaska: "Přednáška",
  workshop: "Workshop",
} as const;

export type LectureType = keyof typeof LECTURE_TYPE_LABEL;
