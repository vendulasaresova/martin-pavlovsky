import type { PaymentBlock } from "@/lib/email/templates";
import { paymentQrDataUrl } from "@/lib/payment-qr";

// The payment part of a confirmation e-mail: amount, message, and the same
// QR the page showed, as a PNG for an inline image. Pass `dataUrl` when the
// action already rendered the QR for the page.
export async function paymentBlock(
  amountCents: number,
  message: string,
  dataUrl?: string
): Promise<PaymentBlock> {
  const url = dataUrl ?? (await paymentQrDataUrl({ amountCents, message }));
  return { amountCents, message, qrPngBase64: url.replace(/^data:image\/png;base64,/, "") };
}
