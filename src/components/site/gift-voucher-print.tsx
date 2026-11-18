import QRCode from "qrcode";

import { Logo } from "@/design-system/atoms/logo";
import { TRAINER_PHONE_LABEL } from "@/lib/constants";
import {
  GIFT_VOUCHER_VALID_MONTHS,
  formatVoucherDate,
  formatVoucherSerial,
  voucherUrl,
} from "@/lib/gift-vouchers";
import { formatPrice } from "@/lib/price";

export type PrintableVoucher = {
  code: string;
  serial: number | null;
  serviceName: string | null;
  priceCents: number | null;
  validUntil: string | null;
  dedication: string | null;
  // Printed for a counter, not sold yet: the service and date stay blank
  // lines and the back tells the buyer how to pay for it.
  unsold: boolean;
};

async function qrSrc(code: string) {
  const svg = await QRCode.toString(voucherUrl(code), { type: "svg", margin: 0, errorCorrectionLevel: "M" });
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// A blank line to fill in by hand on an unsold printed voucher.
function Blank() {
  return <span className="inline-block h-[1.2em] w-[52mm] border-b border-foreground/40 align-bottom" />;
}

function Front({ v }: { v: PrintableVoucher }) {
  return (
    <section className="flex h-full flex-col justify-between p-[14mm]">
      <Logo className="text-[10pt]" />

      <div className="flex flex-col gap-[6mm]">
        <p className="text-[9pt] font-medium tracking-eyebrow text-muted-foreground uppercase">Dárkový poukaz</p>
        <h1 className="font-heading text-[34pt] leading-[1.05] font-medium tracking-tight text-balance">
          {v.serviceName ?? "Čas pro sebe"}
        </h1>
        {v.dedication && <p className="max-w-[100mm] text-[12pt] leading-snug text-foreground/80">{v.dedication}</p>}
      </div>

      <div className="flex items-end justify-between gap-[6mm] border-t border-foreground/15 pt-[5mm]">
        <div className="flex flex-col gap-[1mm]">
          <span className="text-[8pt] tracking-eyebrow text-muted-foreground uppercase">Kód poukazu</span>
          <span className="font-mono text-[15pt] font-medium tracking-wider">{v.code}</span>
        </div>
        <div className="flex flex-col items-end gap-[1mm] text-right">
          <span className="text-[8pt] tracking-eyebrow text-muted-foreground uppercase">Platí do</span>
          <span className="text-[11pt]">
            {v.validUntil ? formatVoucherDate(v.validUntil) : `${GIFT_VOUCHER_VALID_MONTHS} měsíců od zakoupení`}
          </span>
        </div>
      </div>
    </section>
  );
}

function Back({ v, qr }: { v: PrintableVoucher; qr: string }) {
  return (
    <section className="flex h-full flex-col gap-[7mm] p-[14mm] text-[10pt] leading-relaxed">
      <div className="flex flex-col gap-[2mm]">
        <h2 className="font-heading text-[14pt] font-medium">Na co poukaz platí</h2>
        <p>
          <span className="text-muted-foreground">Služba / hodnota: </span>
          {v.serviceName ? (
            <span className="font-medium">
              {v.serviceName}
              {v.priceCents != null && ` / ${formatPrice(v.priceCents)}`}
            </span>
          ) : (
            <Blank />
          )}
        </p>
        <p>
          <span className="text-muted-foreground">Platnost do: </span>
          {v.validUntil ? <span className="font-medium">{formatVoucherDate(v.validUntil)}</span> : <Blank />}
        </p>
      </div>

      <div className="flex flex-col gap-[2mm]">
        <h2 className="font-heading text-[14pt] font-medium">Jak poukaz uplatnit?</h2>
        <ol className="flex list-decimal flex-col gap-[1.5mm] pl-[5mm] marker:text-muted-foreground">
          <li>Naskenuj QR kód nebo otevři martinpavlovsky.cz/poukaz.</li>
          <li>
            Zadej svůj unikátní kód: <span className="font-mono font-medium tracking-wide">{v.code}</span>
          </li>
          <li>
            Vyber si termín nebo mi rovnou napiš na {TRAINER_PHONE_LABEL} (klidně i na WhatsApp) a všechno
            domluvíme.
          </li>
        </ol>
      </div>

      {v.unsold && (
        <p className="rounded-[3mm] bg-muted px-[4mm] py-[3mm] text-[9pt] leading-snug">
          <span className="font-medium">Kupuješ poukaz?</span> Naskenuj QR kód, vyber službu a zaplať převodem.
          Poukaz začne platit, jakmile platba dorazí.
        </p>
      )}

      <div className="mt-auto flex items-end gap-[6mm]">
        {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG data URL, nothing to optimize */}
        <img src={qr} alt={`QR kód poukazu ${v.code}`} className="size-[30mm] shrink-0" />
        <div className="flex flex-col gap-[1mm] text-[9pt] leading-snug text-muted-foreground">
          <span className="font-medium text-foreground">Martin Pavlovský</span>
          <span>martinpavlovsky@email.cz | {TRAINER_PHONE_LABEL}</span>
          <span>Brno: Modřice · nám. SNP · Jundrov</span>
          {v.serial != null && <span className="pt-[1mm] text-[7pt]">{formatVoucherSerial(v.serial)}</span>}
        </div>
      </div>
    </section>
  );
}

// Sizes here are in mm and pt, not the type roles: this is a sheet of
// paper with a fixed size, and the roles scale with the screen.
//
// One A4 sheet per voucher, landscape: the back on the left, the front on
// the right, so folded in half it is an A5 card with the front as its
// cover. Prints on any home printer, one side only.
export async function GiftVoucherSheets({ vouchers }: { vouchers: PrintableVoucher[] }) {
  const qrs = await Promise.all(vouchers.map((v) => qrSrc(v.code)));
  return (
    <>
      <style>{`
        @page { size: A4 landscape; margin: 0; }
        @media print {
          .voucher-sheet { box-shadow: none !important; margin: 0 !important; break-after: page; }
          .voucher-screen-only { display: none !important; }
        }
      `}</style>
      <div className="flex flex-col items-center gap-8 print:block">
        {vouchers.map((v, i) => (
          <article
            key={v.code}
            className="voucher-sheet grid h-[210mm] w-[297mm] shrink-0 grid-cols-2 bg-card text-foreground shadow-lg ring-1 ring-foreground/5 print:ring-0"
          >
            <div className="border-r border-dashed border-foreground/15">
              <Back v={v} qr={qrs[i]} />
            </div>
            <Front v={v} />
          </article>
        ))}
      </div>
    </>
  );
}
