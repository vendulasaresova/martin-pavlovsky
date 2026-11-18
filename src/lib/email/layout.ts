// The look of every e-mail the app sends: the same layout as the Supabase
// auth e-mails in supabase/templates (generated from one layout too), so a
// voucher confirmation sits next to the invite as one family. Plain
// strings of table-based HTML with inline styles, which is what mail
// clients render reliably.

import { emailSiteUrl } from "@/lib/email/send";

const HEAD_FONT =
  "'Bricolage Grotesque', 'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const BODY_FONT =
  "'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

// The site's ink scale: 50 page, 0 card, 100 lines, 500 muted, 600 body, 950 ink.
const INK = {
  page: "#f1f4f8",
  card: "#ffffff",
  line: "#e4e8ed",
  muted: "#6c747f",
  body: "#4f565f",
  ink: "#080a0d",
} as const;

// Everything a visitor typed (names, dedications) goes through this.
export function esc(value: string | null | undefined) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function paragraph(html: string, { muted = false, small = false, margin = "0 0 20px 0" } = {}) {
  return `<p style="margin:${margin}; font-size:${small ? 14 : 16}px; line-height:1.6; color:${
    muted ? INK.muted : INK.body
  };">${html}</p>`;
}

// Label / value rows (what was ordered, the price, the code).
export function details(rows: [string, string][]) {
  const body = rows
    .map(
      ([label, value], i) => `<tr>
        <td style="padding:10px 16px 10px 0; ${i ? `border-top:1px solid ${INK.line};` : ""} font-size:14px; line-height:1.5; color:${INK.muted}; white-space:nowrap; vertical-align:top;">${label}</td>
        <td style="padding:10px 0; ${i ? `border-top:1px solid ${INK.line};` : ""} font-size:15px; line-height:1.5; color:${INK.ink}; font-weight:500;">${value}</td>
      </tr>`
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px 0;">${body}</table>`;
}

export function button(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px 0;">
    <tr><td align="center" bgcolor="${INK.ink}" style="border-radius:999px;">
      <a href="${esc(href)}" style="display:inline-block; padding:15px 30px; font-family:${BODY_FONT}; font-size:15px; font-weight:500; color:#ffffff; text-decoration:none; border-radius:999px;">${label}<span style="padding-left:8px; font-size:18px; line-height:1;">&rsaquo;</span></a>
    </td></tr>
  </table>`;
}

export function image(src: string, alt: string, size = 200) {
  return `<img src="${esc(src)}" alt="${esc(alt)}" width="${size}" height="${size}" style="display:block; width:${size}px; height:${size}px; margin:0 0 24px 0; border:1px solid ${INK.line}; border-radius:12px;" />`;
}

function signature(closing: string) {
  return `<p style="margin:32px 0 0 0; font-size:16px; line-height:1.6; color:${INK.body};">${closing}</p>
  <p style="margin:2px 0 0 0; font-family:${HEAD_FONT}; font-size:18px; line-height:1.4; font-weight:500; letter-spacing:-0.01em; color:${INK.ink};">Martin Pavlovský</p>`;
}

export function emailPage({
  title,
  preheader,
  eyebrow,
  heading,
  body,
  closing,
  footer,
}: {
  title: string;
  preheader: string;
  eyebrow: string;
  heading: string;
  body: string;
  // Signed by Martin when set (e-mails to clients); left out for his own
  // notifications.
  closing?: string;
  footer: string;
}) {
  const site = emailSiteUrl();
  return `<!DOCTYPE html>
<html lang="cs">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>${esc(title)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600&family=Geist:wght@400;500;600&display=swap" rel="stylesheet" />
    <style>
      @media (max-width: 480px) {
        .mp-card { padding: 32px 24px 28px 24px !important; }
        .mp-outer { padding: 28px 12px 36px 12px !important; }
      }
    </style>
  </head>
  <body style="margin:0; padding:0; background-color:${INK.page}; -webkit-font-smoothing:antialiased;">
    <div style="display:none; max-height:0; overflow:hidden; opacity:0; color:transparent;">${esc(preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${INK.page};">
      <tr>
        <td class="mp-outer" align="center" style="padding:40px 16px 48px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:640px;">
            <tr>
              <td style="padding:0 4px 28px 4px; font-family:${HEAD_FONT}; font-size:13px; font-weight:600; letter-spacing:0.14em; text-transform:uppercase; color:${INK.ink};">Martin Pavlovský</td>
            </tr>
            <tr>
              <td class="mp-card" style="background-color:${INK.card}; border:1px solid ${INK.line}; border-radius:16px; padding:48px 48px 40px 48px; font-family:${BODY_FONT};">
                <p style="margin:0 0 14px 0; font-size:12px; font-weight:500; letter-spacing:0.14em; text-transform:uppercase; color:${INK.muted};">${eyebrow}</p>
                <h1 style="margin:0 0 20px 0; font-family:${HEAD_FONT}; font-size:28px; line-height:1.2; font-weight:500; letter-spacing:-0.02em; color:${INK.ink};">${heading}</h1>
                ${body}
                ${closing ? signature(closing) : ""}
              </td>
            </tr>
            <tr>
              <td style="padding:24px 4px 0 4px; font-family:${BODY_FONT}; font-size:12px; line-height:1.6; color:${INK.muted};">
                ${footer}<br />
                <a href="${site}" style="color:${INK.body}; text-decoration:underline;">martinpavlovsky.cz</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
