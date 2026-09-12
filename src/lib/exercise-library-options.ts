// Kept in a plain module (no server-only import chain) so both a server
// page and the "use client" training-plan editor can use these — same
// reasoning as lib/training-sets.ts.

export const MUSCLE_GROUP_OPTIONS = [
  { value: "Nohy", label: "Nohy" },
  { value: "Záda", label: "Záda" },
  { value: "Hrudník", label: "Hrudník" },
  { value: "Ramena", label: "Ramena" },
  { value: "Biceps", label: "Biceps" },
  { value: "Triceps", label: "Triceps" },
  { value: "Předloktí", label: "Předloktí" },
  { value: "Core / břicho", label: "Core / břicho" },
  { value: "Lýtka", label: "Lýtka" },
  { value: "Celé tělo", label: "Celé tělo" },
];

export const EQUIPMENT_OPTIONS = [
  { value: "Velká činka", label: "Velká činka" },
  { value: "Jednoručky", label: "Jednoručky" },
  { value: "Stroj", label: "Stroj" },
  { value: "Kladka", label: "Kladka" },
  { value: "Guma", label: "Guma" },
  { value: "Vlastní váha", label: "Vlastní váha" },
  { value: "Kettlebell", label: "Kettlebell" },
  { value: "TRX", label: "TRX" },
  { value: "Jiné", label: "Jiné" },
];
