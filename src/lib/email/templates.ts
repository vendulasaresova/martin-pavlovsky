// Every e-mail the app sends, one builder each. To clients: „Ahoj“ and
// tykání, the same voice as the website and the client zone. To Martin: short
// notifications with a link straight into admin.

import { clientAccessLinkUrl } from "@/lib/client-access-link";
import { button, details, emailPage, esc, image, paragraph } from "@/lib/email/layout";
import { emailSiteUrl, TRAINER_NOTIFY_EMAIL, type Email } from "@/lib/email/send";
import { formatCzechDayMonth, formatCzechTime } from "@/lib/date";
import { GIFT_VOUCHER_VALID_MONTHS, formatVoucherDate } from "@/lib/gift-vouchers";
import { TRAINER_ACCOUNT_DISPLAY } from "@/lib/payment-qr";
import { formatPrice } from "@/lib/price";
import { greeting } from "@/lib/salutation";

const QR_CID = "platba-qr";

function when(startsAt: Date) {
  return `${formatCzechDayMonth(startsAt)} v ${formatCzechTime(startsAt)}`;
}

// --- Dárkový poukaz: the buyer -------------------------------------------

// Right after ordering on the web: what to pay and how, the QR inline.
export function voucherOrderedEmail(v: {
  to: string;
  code: string;
  serviceName: string;
  amountCents: number;
  paymentMessage: string;
  qrPngBase64: string;
}): Email {
  const price = formatPrice(v.amountCents);
  const html = emailPage({
    title: "Objednávka dárkového poukazu",
    preheader: `Poukaz ${v.code} na ${v.serviceName}: zbývá zaplatit ${price}.`,
    eyebrow: "Dárkový poukaz",
    heading: "Díky za objednávku",
    body:
      paragraph(
        "Ahoj,<br />poukaz máš rezervovaný. Začne platit, jakmile mi dorazí platba. Pak ti pošlu e‑mail s odkazem, kde si ho vytiskneš nebo uložíš jako PDF."
      ) +
      details([
        ["Poukaz", esc(v.serviceName)],
        ["Kód", esc(v.code)],
        ["K zaplacení", price],
        ["Účet", TRAINER_ACCOUNT_DISPLAY],
        ["Zpráva pro příjemce", esc(v.paymentMessage)],
      ]) +
      paragraph("Nejrychleji zaplatíš načtením QR kódu v bankovní aplikaci:", { margin: "0 0 12px 0" }) +
      image(`cid:${QR_CID}`, "QR kód pro platbu") +
      paragraph(`Poukaz platí ${GIFT_VOUCHER_VALID_MONTHS} měsíců od zaplacení.`, { muted: true, small: true }),
    closing: "Měj se",
    footer: "Tenhle e‑mail ti přišel kvůli objednávce dárkového poukazu na martinpavlovsky.cz.",
  });
  return {
    to: v.to,
    subject: `Dárkový poukaz ${v.code}: údaje k platbě`,
    html,
    text: `Díky za objednávku dárkového poukazu ${v.code} (${v.serviceName}).\nK zaplacení: ${price}\nÚčet: ${TRAINER_ACCOUNT_DISPLAY}\nZpráva pro příjemce: ${v.paymentMessage}\n\nPoukaz začne platit, jakmile dorazí platba.\nMartin Pavlovský`,
    replyTo: TRAINER_NOTIFY_EMAIL,
    attachments: [{ filename: "platba-qr.png", content: v.qrPngBase64, contentId: QR_CID }],
  };
}

// The payment arrived (or Martin issued it): the voucher is valid.
export function voucherActiveEmail(v: {
  to: string;
  code: string;
  serviceName: string;
  validUntil: string;
}): Email {
  const site = emailSiteUrl();
  const printUrl = `${site}/tisk/poukaz/${encodeURIComponent(v.code)}`;
  const voucherUrl = `${site}/poukaz/${encodeURIComponent(v.code)}`;
  const until = formatVoucherDate(v.validUntil);
  const html = emailPage({
    title: "Dárkový poukaz platí",
    preheader: `Poukaz ${v.code} na ${v.serviceName} platí do ${until}.`,
    eyebrow: "Dárkový poukaz",
    heading: "Poukaz platí",
    body:
      paragraph("Ahoj,<br />platba dorazila, díky. Poukaz je aktivní a můžeš ho darovat.") +
      details([
        ["Poukaz", esc(v.serviceName)],
        ["Kód", esc(v.code)],
        ["Platí do", until],
      ]) +
      paragraph("Poukaz si vytiskneš nebo uložíš jako PDF tady:", { margin: "0 0 16px 0" }) +
      button(printUrl, "Vytisknout poukaz") +
      paragraph(
        `Obdarovaný ho uplatní na <a href="${esc(voucherUrl)}" style="color:inherit;">martinpavlovsky.cz/poukaz</a>, kde zadá kód a rovnou si vybere termín.`,
        { muted: true, small: true, margin: "24px 0 0 0" }
      ),
    closing: "Měj se",
    footer: "Tenhle e‑mail ti přišel kvůli nákupu dárkového poukazu na martinpavlovsky.cz.",
  });
  return {
    to: v.to,
    subject: `Dárkový poukaz ${v.code} platí`,
    html,
    text: `Platba dorazila, díky. Poukaz ${v.code} (${v.serviceName}) platí do ${until}.\nVytisknout nebo uložit jako PDF: ${printUrl}\nUplatnění: ${voucherUrl}\n\nMartin Pavlovský`,
    replyTo: TRAINER_NOTIFY_EMAIL,
  };
}

// --- Dárkový poukaz: the recipient ---------------------------------------

export function voucherRedeemedEmail(v: {
  to: string;
  code: string;
  serviceName: string;
  slotLabel: string;
  startsAt: Date;
  intake: boolean;
}): Email {
  const html = emailPage({
    title: "Termín je rezervovaný",
    preheader: `${v.slotLabel}: ${when(v.startsAt)}. Zaplaceno poukazem.`,
    eyebrow: "Dárkový poukaz",
    heading: "Termín je rezervovaný",
    body:
      paragraph("Ahoj,<br />poukaz je uplatněný a termín máš rezervovaný. Je zaplacený poukazem, nic dalšího neplatíš.") +
      details([
        [v.slotLabel === v.serviceName ? "Služba" : "Poukaz", esc(v.serviceName)],
        [v.slotLabel === v.serviceName ? "Termín" : v.slotLabel, when(v.startsAt)],
        ["Kód poukazu", esc(v.code)],
      ]) +
      (v.intake
        ? paragraph(
            "Před úvodní konzultací prosím vyplň v klientské zóně vstupní anamnézu, nejpozději 24 hodin předem.",
            { margin: "0 0 16px 0" }
          ) + button(clientAccessLinkUrl(v.to), "Založit přístup")
        : paragraph("Kdyby ti termín nakonec nevyhovoval, stačí odpovědět na tenhle e‑mail.", {
            muted: true,
            small: true,
          })),
    closing: "Těším se na tebe",
    footer: "Tenhle e‑mail ti přišel kvůli uplatnění dárkového poukazu na martinpavlovsky.cz.",
  });
  return {
    to: v.to,
    subject: `Termín rezervován: ${v.slotLabel}, ${when(v.startsAt)}`,
    html,
    text: `Poukaz ${v.code} (${v.serviceName}) je uplatněný.\n${v.slotLabel}: ${when(v.startsAt)}\nZaplaceno poukazem.\n\nMartin Pavlovský`,
    replyTo: TRAINER_NOTIFY_EMAIL,
  };
}

// --- Martin --------------------------------------------------------------

function notice(v: { subject: string; heading: string; intro: string; rows: [string, string][]; href: string; cta: string }): Email {
  const html = emailPage({
    title: v.subject,
    preheader: v.intro,
    eyebrow: "Upozornění z webu",
    heading: v.heading,
    body: paragraph(v.intro) + details(v.rows) + button(`${emailSiteUrl()}${v.href}`, v.cta),
    footer: "Automatické upozornění z martinpavlovsky.cz.",
  });
  const text = `${v.intro}\n\n${v.rows.map(([l, val]) => `${l}: ${val.replace(/<[^>]+>/g, "")}`).join("\n")}\n\n${emailSiteUrl()}${v.href}`;
  return { to: TRAINER_NOTIFY_EMAIL, subject: v.subject, html, text };
}

function contactRows(c: { name: string; email: string; phone?: string | null }): [string, string][] {
  const rows: [string, string][] = [
    ["Jméno", esc(c.name)],
    ["E‑mail", esc(c.email)],
  ];
  if (c.phone) rows.push(["Telefon", esc(c.phone)]);
  return rows;
}

export function trainerVoucherOrderedEmail(v: {
  code: string;
  serviceName: string;
  amountCents: number;
  buyer: { name: string; email: string; phone?: string | null };
  dedication?: string | null;
  printed: boolean;
}): Email {
  const rows: [string, string][] = [
    ["Poukaz", esc(v.serviceName)],
    ["Kód", esc(v.code)],
    ["Cena", formatPrice(v.amountCents)],
    ...contactRows(v.buyer),
  ];
  if (v.dedication) rows.push(["Věnování", esc(v.dedication)]);
  return notice({
    subject: `Nový dárkový poukaz: ${v.serviceName}, ${formatPrice(v.amountCents)}`,
    heading: "Někdo kupuje poukaz",
    intro: v.printed
      ? `Vytištěný poukaz ${v.code} se právě kupuje přes web a čeká se na platbu. Až uvidíš peníze na účtu, potvrď ji v adminu.`
      : `Na webu se objednal dárkový poukaz a čeká se na platbu. Až uvidíš peníze na účtu, potvrď ji v adminu.`,
    rows,
    href: "/admin/poukazy",
    cta: "Otevřít poukazy",
  });
}

export function trainerVoucherRedeemedEmail(v: {
  code: string;
  serviceName: string;
  slotLabel: string;
  startsAt: Date;
  client: { name: string; email: string; phone?: string | null };
}): Email {
  return notice({
    subject: `Poukaz uplatněn: ${v.serviceName}, ${when(v.startsAt)}`,
    heading: "Poukaz uplatněn",
    intro: `Poukaz ${v.code} je uplatněný a termín je v kalendáři, zaplacený poukazem.`,
    rows: [["Služba", esc(v.serviceName)], [v.slotLabel === v.serviceName ? "Termín" : v.slotLabel, when(v.startsAt)], ...contactRows(v.client)],
    href: "/admin/calendar",
    cta: "Otevřít kalendář",
  });
}

export function trainerNewOrderEmail(v: {
  serviceName: string;
  amountCents: number | null;
  startsAt: Date | null;
  client: { name: string; email: string; phone?: string | null };
}): Email {
  const rows: [string, string][] = [["Objednávka", esc(v.serviceName)]];
  if (v.startsAt) rows.push(["Termín", when(v.startsAt)]);
  rows.push(["K zaplacení", v.amountCents == null ? "Už zaplaceno dřív" : formatPrice(v.amountCents)]);
  rows.push(...contactRows(v.client));
  return notice({
    subject: `Nová objednávka: ${v.serviceName}${v.startsAt ? `, ${when(v.startsAt)}` : ""}`,
    heading: "Nová objednávka z webu",
    intro: "Na webu přišla nová objednávka. Až dorazí platba, potvrď ji v adminu.",
    rows,
    href: "/admin/payments",
    cta: "Otevřít objednávky",
  });
}

// --- Clients: bookings, orders, payments, lectures, plans ------------------

export type PaymentBlock = { amountCents: number; message: string; qrPngBase64: string };

// One shape for every confirmation to a client: what, when, and, if
// something is still to pay, the account and the QR inline.
function clientEmail(v: {
  to: string;
  // „Jano“ → „Ahoj Jano,“ (clients.salutation); without it just „Ahoj,“.
  salutation?: string | null;
  subject: string;
  preheader: string;
  eyebrow: string;
  heading: string;
  intro: string;
  rows: [string, string][];
  payment?: PaymentBlock | null;
  after?: string;
  closing?: string;
  footer: string;
}): Email {
  const paymentHtml = v.payment
    ? details([
        ["K zaplacení", formatPrice(v.payment.amountCents)],
        ["Účet", TRAINER_ACCOUNT_DISPLAY],
        ["Zpráva pro příjemce", esc(v.payment.message)],
      ]) +
      paragraph("Nejrychleji zaplatíš načtením QR kódu v bankovní aplikaci:", { margin: "0 0 12px 0" }) +
      image(`cid:${QR_CID}`, "QR kód pro platbu")
    : "";
  const html = emailPage({
    title: v.subject,
    preheader: v.preheader,
    eyebrow: v.eyebrow,
    heading: v.heading,
    body: paragraph(`${esc(greeting(v.salutation))}<br />${v.intro}`) + details(v.rows) + paymentHtml + (v.after ?? ""),
    closing: v.closing ?? "Měj se",
    footer: v.footer,
  });
  const strip = (s: string) => s.replace(/<[^>]+>/g, "").replaceAll("&nbsp;", " ");
  const text = [
    `${greeting(v.salutation)}\n${strip(v.intro)}`,
    v.rows.map(([l, val]) => `${l}: ${strip(val)}`).join("\n"),
    v.payment
      ? `K zaplacení: ${formatPrice(v.payment.amountCents)}\nÚčet: ${TRAINER_ACCOUNT_DISPLAY}\nZpráva pro příjemce: ${v.payment.message}`
      : "",
    v.after ? strip(v.after) : "",
    "Martin Pavlovský",
  ]
    .filter(Boolean)
    .join("\n\n");
  return {
    to: v.to,
    subject: v.subject,
    html,
    text,
    replyTo: TRAINER_NOTIFY_EMAIL,
    attachments: v.payment
      ? [{ filename: "platba-qr.png", content: v.payment.qrPngBase64, contentId: QR_CID }]
      : undefined,
  };
}

const FOOTER_BOOKING = "Tenhle e‑mail ti přišel kvůli rezervaci na martinpavlovsky.cz.";

function zoneLink(path: string, label: string) {
  return (
    paragraph("Všechno najdeš i v klientské zóně:", { margin: "8px 0 16px 0" }) +
    button(`${emailSiteUrl()}${path}`, label)
  );
}

// A booked session (web, client zone, intro call): what and when, plus
// payment details when something is to pay.
export function bookingConfirmationEmail(v: {
  to: string;
  salutation?: string | null;
  serviceName: string;
  startsAt: Date;
  priceCents?: number | null;
  payment?: PaymentBlock | null;
  inZone?: boolean;
}): Email {
  const rows: [string, string][] = [
    ["Služba", esc(v.serviceName)],
    ["Termín", when(v.startsAt)],
  ];
  if (!v.payment && v.priceCents) rows.push(["Cena", formatPrice(v.priceCents)]);
  return clientEmail({
    to: v.to,
    salutation: v.salutation,
    subject: `Rezervace: ${v.serviceName}, ${when(v.startsAt)}`,
    preheader: `${v.serviceName}, ${when(v.startsAt)}.`,
    eyebrow: "Rezervace",
    heading: "Termín máš rezervovaný",
    intro: v.payment
      ? "díky za rezervaci. Termín platí, jakmile mi dorazí platba."
      : "díky za rezervaci, termín máš u mě zapsaný.",
    rows,
    payment: v.payment,
    after:
      (v.inZone ? zoneLink("/client/terminy", "Moje termíny") : "") +
      paragraph("Kdyby ti termín nakonec nevyhovoval, stačí odpovědět na tenhle e‑mail.", {
        muted: true,
        small: true,
        margin: "16px 0 0 0",
      }),
    closing: "Těším se na tebe",
    footer: FOOTER_BOOKING,
  });
}

// A web order (plan, balíček, session): what was ordered, the slot if any,
// and what to pay, or that it's already covered.
export function orderConfirmationEmail(v: {
  to: string;
  salutation?: string | null;
  serviceName: string;
  startsAt: Date | null;
  slotLabel?: string;
  payment: PaymentBlock | null;
  intake?: boolean;
}): Email {
  const rows: [string, string][] = [["Objednávka", esc(v.serviceName)]];
  if (v.startsAt) rows.push([v.slotLabel ?? "Termín", when(v.startsAt)]);
  if (!v.payment) rows.push(["Platba", "Už máš zaplaceno z dřívějška"]);
  return clientEmail({
    to: v.to,
    salutation: v.salutation,
    subject: `Objednávka: ${v.serviceName}`,
    preheader: v.payment ? `Zbývá zaplatit ${formatPrice(v.payment.amountCents)}.` : "Objednávka je uložená.",
    eyebrow: "Objednávka",
    heading: "Díky za objednávku",
    intro: v.payment
      ? "objednávku mám. Jakmile mi dorazí platba, potvrdím ji."
      : "objednávku mám a není potřeba nic platit, máš ji pokrytou z dřívějška.",
    rows,
    payment: v.payment,
    after: v.intake
      ? paragraph(
          "Než se uvidíme, vyplň prosím v klientské zóně vstupní anamnézu, nejpozději 24 hodin před úvodní konzultací.",
          { margin: "8px 0 16px 0" }
        ) + button(clientAccessLinkUrl(v.to), "Založit přístup")
      : "",
    footer: "Tenhle e‑mail ti přišel kvůli objednávce na martinpavlovsky.cz.",
  });
}

export function paymentReceivedEmail(v: {
  to: string;
  salutation?: string | null;
  what: string;
  amountCents: number;
  startsAt?: Date | null;
}): Email {
  const rows: [string, string][] = [
    ["Za", esc(v.what)],
    ["Částka", formatPrice(v.amountCents)],
  ];
  if (v.startsAt) rows.push(["Termín", when(v.startsAt)]);
  return clientEmail({
    to: v.to,
    salutation: v.salutation,
    subject: `Platba přijata: ${v.what}`,
    preheader: `${formatPrice(v.amountCents)} za ${v.what}, díky.`,
    eyebrow: "Platba",
    heading: "Platba dorazila",
    intro: v.startsAt ? "platba dorazila, díky. Termín je potvrzený." : "platba dorazila, díky.",
    rows,
    after: zoneLink("/client/platby", "Moje platby"),
    footer: "Tenhle e‑mail ti přišel kvůli platbě na martinpavlovsky.cz.",
  });
}

export function lectureRegistrationEmail(v: {
  to: string;
  salutation?: string | null;
  title: string;
  startsAt: Date;
  location: string;
  payment?: PaymentBlock | null;
  priceCents?: number | null;
}): Email {
  const rows: [string, string][] = [
    ["Akce", esc(v.title)],
    ["Kdy", when(v.startsAt)],
    ["Kde", esc(v.location)],
  ];
  if (!v.payment && v.priceCents) rows.push(["Cena", formatPrice(v.priceCents)]);
  return clientEmail({
    to: v.to,
    salutation: v.salutation,
    subject: `Přihláška: ${v.title}`,
    preheader: `${when(v.startsAt)}, ${v.location}.`,
    eyebrow: "Přihláška",
    heading: "Místo máš",
    intro: v.payment ? "díky za přihlášku. Místo ti držím, jakmile dorazí platba, je jisté." : "díky za přihlášku, místo máš jisté.",
    rows,
    payment: v.payment,
    closing: "Uvidíme se",
    footer: "Tenhle e‑mail ti přišel kvůli přihlášce na akci na martinpavlovsky.cz.",
  });
}

export function bookingCancelledEmail(v: {
  to: string;
  salutation?: string | null;
  serviceName: string;
  startsAt: Date;
}): Email {
  return clientEmail({
    to: v.to,
    salutation: v.salutation,
    subject: `Termín zrušen: ${v.serviceName}, ${when(v.startsAt)}`,
    preheader: `${v.serviceName}, ${when(v.startsAt)} se neuskuteční.`,
    eyebrow: "Zrušený termín",
    heading: "Termín je zrušený",
    intro: "tenhle termín jsem musel zrušit. Omlouvám se. Napiš mi a domluvíme jiný.",
    rows: [
      ["Služba", esc(v.serviceName)],
      ["Termín", when(v.startsAt)],
    ],
    after: zoneLink("/client/terminy", "Vybrat jiný termín"),
    footer: FOOTER_BOOKING,
  });
}

export function bookingMovedEmail(v: {
  to: string;
  salutation?: string | null;
  serviceName: string;
  from: Date;
  to_: Date;
}): Email {
  return clientEmail({
    to: v.to,
    salutation: v.salutation,
    subject: `Termín přesunut: ${v.serviceName}, ${when(v.to_)}`,
    preheader: `Nový termín: ${when(v.to_)}.`,
    eyebrow: "Změna termínu",
    heading: "Termín se posunul",
    intro: "posunul jsem ti termín. Kdyby ti nový čas nevyhovoval, stačí odpovědět na tenhle e‑mail.",
    rows: [
      ["Služba", esc(v.serviceName)],
      ["Nový termín", when(v.to_)],
      ["Původně", when(v.from)],
    ],
    after: zoneLink("/client/terminy", "Moje termíny"),
    footer: FOOTER_BOOKING,
  });
}

export function planReadyEmail(v: {
  to: string;
  salutation?: string | null;
  kind: "nutrition" | "training";
  title: string;
  path: string;
}): Email {
  const what = v.kind === "nutrition" ? "výživový plán" : "tréninkový plán";
  return clientEmail({
    to: v.to,
    salutation: v.salutation,
    subject: `Tvůj ${what} je připravený`,
    preheader: `${v.title} najdeš v klientské zóně.`,
    eyebrow: v.kind === "nutrition" ? "Výživa" : "Trénink",
    heading: `Tvůj ${what} je připravený`,
    intro: `${what.charAt(0).toUpperCase()}${what.slice(1)} máš hotový v klientské zóně, v telefonu i na počítači.`,
    rows: [["Plán", esc(v.title)]],
    after: button(`${emailSiteUrl()}${v.path}`, "Otevřít plán"),
    footer: "Tenhle e‑mail ti přišel, protože máš na martinpavlovsky.cz klientskou zónu.",
  });
}

export function reminderEmail(v: {
  to: string;
  salutation?: string | null;
  serviceName: string;
  startsAt: Date;
  notes?: string | null;
}): Email {
  return clientEmail({
    to: v.to,
    salutation: v.salutation,
    subject: `Zítra: ${v.serviceName} v ${formatCzechTime(v.startsAt)}`,
    preheader: `Připomínám zítřejší termín, ${when(v.startsAt)}.`,
    eyebrow: "Připomínka",
    heading: "Zítra se vidíme",
    intro: "připomínám zítřejší termín.",
    rows: [
      ["Služba", esc(v.serviceName)],
      ["Termín", when(v.startsAt)],
    ],
    after: paragraph("Kdyby se ti něco změnilo, dej mi prosím co nejdřív vědět, stačí odpovědět na tenhle e‑mail.", {
      muted: true,
      small: true,
      margin: "8px 0 0 0",
    }),
    closing: "Těším se na tebe",
    footer: FOOTER_BOOKING,
  });
}

// --- Martin: the rest of the notifications -------------------------------

export function trainerNewBookingEmail(v: {
  serviceName: string;
  startsAt: Date;
  amountCents: number | null;
  client: { name: string; email: string; phone?: string | null };
  clientId?: string | null;
  message?: string | null;
  source: "web" | "zone";
}): Email {
  const rows: [string, string][] = [
    ["Služba", esc(v.serviceName)],
    ["Termín", when(v.startsAt)],
    ["K zaplacení", v.amountCents ? formatPrice(v.amountCents) : "Nic, zdarma nebo už zaplaceno"],
    ...contactRows(v.client),
  ];
  if (v.message) rows.push(["Zpráva", esc(v.message)]);
  return notice({
    subject: `Nová rezervace: ${v.serviceName}, ${when(v.startsAt)}`,
    heading: "Nová rezervace",
    intro: v.source === "zone" ? "Klient si rezervoval termín v klientské zóně." : "Na webu přišla nová rezervace.",
    rows,
    href: v.clientId ? `/admin/clients/${v.clientId}?tab=setkani` : "/admin/calendar",
    cta: "Otevřít v adminu",
  });
}

export function trainerLectureRegistrationEmail(v: {
  title: string;
  startsAt: Date;
  lectureId: string;
  client: { name: string; email: string; phone?: string | null };
}): Email {
  return notice({
    subject: `Nová přihláška: ${v.title}`,
    heading: "Nová přihláška na akci",
    intro: `Na ${v.title} (${when(v.startsAt)}) se přihlásil další člověk.`,
    rows: [["Akce", esc(v.title)], ...contactRows(v.client)],
    href: `/admin/lectures/${v.lectureId}`,
    cta: "Otevřít akci",
  });
}

export function trainerBookingCancelledEmail(v: {
  serviceName: string;
  startsAt: Date;
  clientName: string;
  clientId: string;
  refundCents: number;
}): Email {
  return notice({
    subject: `Zrušený termín: ${v.clientName}, ${when(v.startsAt)}`,
    heading: "Klient zrušil termín",
    intro: v.refundCents > 0 ? `Je potřeba vrátit ${formatPrice(v.refundCents)}.` : "Nic se nevrací.",
    rows: [
      ["Klient", esc(v.clientName)],
      ["Služba", esc(v.serviceName)],
      ["Termín", when(v.startsAt)],
    ],
    href: `/admin/clients/${v.clientId}?tab=setkani`,
    cta: "Otevřít klienta",
  });
}

export function trainerIntakeSubmittedEmail(v: { clientName: string; clientId: string }): Email {
  return notice({
    subject: `Vstupní anamnéza: ${v.clientName}`,
    heading: "Nová vstupní anamnéza",
    intro: `Vstupní anamnéza od klienta ${v.clientName} je vyplněná. Můžeš začít připravovat plán.`,
    rows: [["Klient", esc(v.clientName)]],
    href: `/admin/clients/${v.clientId}/anamneza`,
    cta: "Otevřít anamnézu",
  });
}
