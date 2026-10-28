import QRCode from "qrcode";

// Hardcoded until multiple trainers exist — same convention as the
// "— Martin" signature in event-row.tsx's clientMessage quote.
const TRAINER_ACCOUNT_NUMBER = "263794877";
const TRAINER_BANK_CODE = "0300";

// Standard IBAN check-digit algorithm (ISO 7064 MOD97-10) — ACC in a
// Czech SPAYD QR must be IBAN, not the local "účet/kód banky" form. No
// account prefix (the part before the dash) on this account, so that
// segment is all zeros.
function czechIban(accountNumber: string, bankCode: string, prefix = "0"): string {
  const bban =
    bankCode.padStart(4, "0") + prefix.padStart(6, "0") + accountNumber.padStart(10, "0");
  // BBAN + country code as digits (C=12, Z=35) + "00" check placeholder.
  const rearranged = `${bban}123500`;
  let remainder = 0;
  for (const digit of rearranged) {
    remainder = (remainder * 10 + Number(digit)) % 97;
  }
  const check = String(98 - remainder).padStart(2, "0");
  return `CZ${check}${bban}`;
}

export const TRAINER_IBAN = czechIban(TRAINER_ACCOUNT_NUMBER, TRAINER_BANK_CODE);
// Local-format fallback shown as plain text next to the QR, for a manual
// transfer or just double-checking the QR scanned the right account.
export const TRAINER_ACCOUNT_DISPLAY = `${TRAINER_ACCOUNT_NUMBER}/${TRAINER_BANK_CODE}`;

// SPAYD values can't carry diacritics or "*" (the field separator) — bank
// apps vary in how forgiving they are, so this strips both rather than
// risk a QR a client's app refuses to parse.
function spaydSafe(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\*/g, "");
}

// SPD (Short Payment Descriptor) — the Czech/Slovak bank-QR standard every
// local banking app can scan directly into a prefilled transfer, no
// payment gateway or account of our own with a processor involved. No
// X-VS (variable symbol): this app's payment/event ids are UUIDs, not the
// short numeric IDs SPAYD expects there, so the message carries whatever
// identifies the payment for a trainer matching it up by hand instead.
export function buildSpaydString({
  amountCents,
  message,
}: {
  amountCents: number;
  message: string;
}): string {
  const amount = (amountCents / 100).toFixed(2);
  return `SPD*1.0*ACC:${TRAINER_IBAN}*AM:${amount}*CC:CZK*MSG:${spaydSafe(message)}`;
}

export async function paymentQrDataUrl(params: {
  amountCents: number;
  message: string;
}): Promise<string> {
  const spayd = buildSpaydString(params);
  return QRCode.toDataURL(spayd, { errorCorrectionLevel: "M", margin: 1, width: 320 });
}
