// Oslovení in e-mails to a client: „Ahoj Jano,“. The first name in the
// vocative, which Martin confirms in the invite dialog (invite-client-
// button.tsx) and which is saved on the client (clients.salutation) for
// every later e-mail. This only suggests it: the vocative can't be derived
// reliably for every name (Nikola, foreign names), hence the confirmation.

// Older invites saved a formal oslovení („paní Nováková“, „pane Nováku“)
// for the vykání e-mails; with tykání those don't fit, so they count as
// none (the e-mail then just says „Ahoj,“).
export function usableSalutation(value: string | null | undefined): string | null {
  const v = value?.trim();
  if (!v || /^(paní|pane|pan|slečno)\b/i.test(v)) return null;
  return v;
}

// „Ahoj Jano,“ / „Ahoj,“ — the greeting line itself.
export function greeting(salutation: string | null | undefined) {
  const s = usableSalutation(salutation);
  return s ? `Ahoj ${s},` : "Ahoj,";
}

// First name (the first word of the full name) → its vocative.
export function suggestSalutation(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0] ?? "";
  if (!first) return "";
  return vocative(first);
}

function vocative(name: string): string {
  const lower = name.toLowerCase();
  // Vowel endings other than -a stay (Marie, Lucie, Hugo, Jiří, René),
  // only -a changes, below.
  if (/[eěioyíéuů]$/.test(lower)) return name;
  // -a → -o: Jana → Jano, Petra → Petro, Honza → Honzo.
  if (/a$/.test(lower)) return `${name.slice(0, -1)}o`;
  // Fleeting e: Marek → Marku, Zdeněk → Zdeňku, Pavel → Pavle, Karel → Karle
  // (but Daniel → Danieli, Marcel → Marceli, below).
  if (/něk$/.test(lower)) return `${name.slice(0, -3)}ňku`;
  if (/ek$/.test(lower)) return `${name.slice(0, -2)}ku`;
  if (lower === "pavel" || lower === "karel") return `${name.slice(0, -2)}le`;
  if (/el$/.test(lower)) return `${name}i`;
  // Consonant + r: Petr → Petře, Alexandr → Alexandře.
  if (/[^aeiouyáéíóúůý]r$/.test(lower)) return `${name.slice(0, -1)}ře`;
  // Velars: Dominik → Dominiku, Vojtěch → Vojtěchu, Oleg → Olegu.
  if (/(k|h|g|ch)$/.test(lower)) return `${name}u`;
  // Soft and sibilant endings: Tomáš → Tomáši, Ondřej → Ondřeji, Max → Maxi.
  if (/[šžčřcjťďňxsz]$/.test(lower)) return `${name}i`;
  // Everything else: Jan → Jane, Martin → Martine, David → Davide.
  return `${name}e`;
}
