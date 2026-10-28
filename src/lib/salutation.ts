// Best-effort Czech oslovení for the client-zone invite e-mail, from the
// client's full name: "Jana Nováková" → "paní Nováková", "Petr Novák" →
// "pane Nováku". Only a prefill — the admin confirms or fixes it before the
// invite goes out (invite-client-button.tsx), because neither gender nor the
// vocative can be derived from a surname reliably (foreign surnames, a woman
// without -ová, irregular declension). Runs before the anamnesis exists, so
// the name is all there is to go on.
export function suggestSalutation(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  const surname = parts.at(-1) ?? "";
  if (!surname) return "";
  const firstName = parts.length > 1 ? parts[0] : "";

  // -ová, -á (Nováková, Černá) — or, for a surname that doesn't show it
  // (Anna Smith), a first name ending in -a/-e (Jana, Marie, Lucie): female,
  // and a woman's surname stays in the nominative.
  const femaleFirstName =
    /[ae]$/i.test(firstName) && !NOT_FEMALE_FIRST_NAMES.has(firstName.toLowerCase());
  if (/á$/i.test(surname) || femaleFirstName) return `paní ${surname}`;

  return `pane ${maleVocative(surname)}`;
}

// First names ending in -a/-e that don't mark a woman: male names and
// nicknames (Honza, Kuba), plus the ones used for both (Nikola, Saša) —
// for those the surname decides, and the admin fixes it if needed.
const NOT_FEMALE_FIRST_NAMES = new Set([
  "honza", "jirka", "kuba", "pepa", "vojta", "franta", "tonda", "jarda",
  "ilja", "luca", "joshua", "nikola", "saša", "míša", "andrea",
]);

function maleVocative(s: string): string {
  // Adjectival (Černý, Pavlovský, Krejčí) and other vowel endings (Janů)
  // — unchanged.
  if (/[ýíeěouů]$/i.test(s)) return s;
  // -a → -o: Svoboda → Svobodo, Procházka → Procházko.
  if (/a$/i.test(s)) return `${s.slice(0, -1)}o`;
  // Fleeting e in -ek: Jelínek → Jelínku, Sedláček → Sedláčku.
  if (/ek$/i.test(s)) return `${s.slice(0, -2)}ku`;
  // Velars: Novák → Nováku, Vlach → Vlachu.
  if (/(k|h|g|ch)$/i.test(s)) return `${s}u`;
  // Soft consonants: Beneš → Beneši, Kovář → Kováři, Kadlec → Kadleci.
  if (/[cčďňřšťžj]$/i.test(s)) return `${s}i`;
  // Other hard consonants: Zeman → Zemane, Doležal → Doležale.
  if (/[bdflmnprstvz]$/i.test(s)) return `${s}e`;
  return s;
}
