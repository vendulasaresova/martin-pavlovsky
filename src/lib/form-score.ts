// "Skóre formy" — Martin's own 0–100 body composition score, shown instead
// of InBody's proprietary score as the headline number (InBody's own score
// stays visible in the measurement detail). A motivational read on form,
// not a medical assessment. Agreed with Martin (2026-10):
//
// 1. A strict linear base score from three parts:
//   Tuk (40 b)            ideal 15 % men / 23 % women (the middle of ACE's
//                         "fitness" band), −1.5 b per percentage point off
//                         the ideal in either direction
//   Svalová hmota (40 b)  skeletal muscle mass as % of body weight, linear
//                         from 0 b at 30 % / 24 % to full at 50 % / 44 %
//                         (men / women); the low end sits far down so
//                         hardly anyone is stuck at 0 and every gain shows
//   Viscerální tuk (20 b) full up to age / 10 (a 30-year-old's target is 3),
//                         −2 b per level above it
// 2. Then a curve with diminishing returns: 100 · (1 − (1 − base/100)^1.15).
//    Going from obesity towards average adds points fast, the climb from
//    good to excellent is gradual, so there's always visible room to grow:
//    obesity lands around 25–30, an average client around 60–65, only the
//    genuinely fit near 100.
//
// Needs sex ("muž"/"žena") and birth date from the anamnesis; without them
// there is no score (null), the UI asks the client to fill them in.

type Sex = "muž" | "žena";

const FAT_IDEAL: Record<Sex, number> = { muž: 15, žena: 23 };
const FAT_PENALTY_PER_POINT = 1.5;
const MUSCLE_RANGE: Record<Sex, { zero: number; full: number }> = {
  muž: { zero: 30, full: 50 },
  žena: { zero: 24, full: 44 },
};
const VISCERAL_PENALTY_PER_LEVEL = 2;
const CURVE_EXPONENT = 1.15;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export type FormScoreProfile = { sex: string | null; birthDate: string | null };

export type FormScoreInput = {
  measuredAt: string; // "YYYY-MM-DD"
  weightKg: number;
  smmKg: number;
  bodyFatPercent: number;
  visceralFatLevel: number;
};

export type FormScore = {
  // The curved headline score.
  total: number;
  // The linear base score and its parts, before the curve.
  base: number;
  fat: number;
  muscle: number;
  visceral: number;
};

// "1 bod", "2 body", "5 bodů"; "−3 body" too, by the absolute value.
export function pointsWord(value: number) {
  const n = Math.abs(Math.round(value));
  if (n === 1) return "bod";
  if (n >= 2 && n <= 4) return "body";
  return "bodů";
}

// Age in whole years on the day of the measurement, not today: an old scan
// keeps the score it had when it was taken.
function ageOn(birthDate: string, onDate: string) {
  const birth = new Date(`${birthDate.slice(0, 10)}T00:00:00`);
  const on = new Date(`${onDate}T00:00:00`);
  let age = on.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    on.getMonth() < birth.getMonth() ||
    (on.getMonth() === birth.getMonth() && on.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

export function computeFormScore(
  profile: FormScoreProfile | null,
  m: FormScoreInput
): FormScore | null {
  const sex = profile?.sex;
  if ((sex !== "muž" && sex !== "žena") || !profile?.birthDate || m.weightKg <= 0) {
    return null;
  }

  const fat = clamp(40 - FAT_PENALTY_PER_POINT * Math.abs(m.bodyFatPercent - FAT_IDEAL[sex]), 0, 40);

  const musclePercent = (m.smmKg / m.weightKg) * 100;
  const { zero, full } = MUSCLE_RANGE[sex];
  const muscle = clamp(((musclePercent - zero) / (full - zero)) * 40, 0, 40);

  const visceralTarget = ageOn(profile.birthDate, m.measuredAt) / 10;
  const visceral = clamp(
    20 - VISCERAL_PENALTY_PER_LEVEL * Math.max(0, m.visceralFatLevel - visceralTarget),
    0,
    20
  );

  const base = fat + muscle + visceral;
  const total = 100 * (1 - Math.pow(1 - base / 100, CURVE_EXPONENT));

  return {
    total: Math.round(total),
    base: Math.round(base),
    fat: Math.round(fat),
    muscle: Math.round(muscle),
    visceral: Math.round(visceral),
  };
}
