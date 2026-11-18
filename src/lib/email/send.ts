// Transactional e-mail straight from the app, through Resend's HTTP API
// (the same Resend account and domain the Supabase auth e-mails use over
// SMTP). No SDK: one POST is all it takes.
//
// Env:
//   RESEND_API_KEY    required to send; without it every send is skipped
//                     (logged), so a missing key never breaks an order
//   EMAIL_REDIRECT_TO local testing: every e-mail goes to this address
//                     instead, its subject marked with the real recipient
//   EMAIL_SITE_URL    local testing: links point here (localhost) instead
//                     of the live site

import { SITE_URL } from "@/lib/constants";

export const EMAIL_FROM = "Martin Pavlovský <martin@martinpavlovsky.cz>";

// Where Martin gets his notifications (new orders, vouchers).
export const TRAINER_NOTIFY_EMAIL = "martinpavlovsky@email.cz";

export function emailSiteUrl() {
  return (process.env.EMAIL_SITE_URL || SITE_URL).replace(/\/$/, "");
}

type Attachment = {
  filename: string;
  // base64
  content: string;
  // Referenced from the HTML as cid:<contentId> (an inline image).
  contentId?: string;
};

export type Email = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  attachments?: Attachment[];
};

// Never throws: an e-mail that fails to go out is logged, the order or
// voucher it belongs to is already saved and stays that way.
export async function sendEmail(email: Email): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn(`[email] RESEND_API_KEY not set, skipped: ${email.subject}`);
    return;
  }

  const redirect = process.env.EMAIL_REDIRECT_TO;
  const to = redirect || email.to;
  const subject = redirect ? `[pro ${email.to}] ${email.subject}` : email.subject;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: [to],
        subject,
        html: email.html,
        text: email.text,
        reply_to: email.replyTo,
        attachments: email.attachments?.map((a) => ({
          filename: a.filename,
          content: a.content,
          content_id: a.contentId,
        })),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`[email] Resend ${res.status} for "${email.subject}": ${await res.text()}`);
    }
  } catch (error) {
    console.error(`[email] sending "${email.subject}" failed:`, error);
  }
}
