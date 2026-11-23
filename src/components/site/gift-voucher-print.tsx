import Image from "next/image";
import QRCode from "qrcode";
import { Scissors } from "lucide-react";

import { formatVoucherDate, formatVoucherSerial, voucherUrl } from "@/lib/gift-vouchers";
import type { VoucherCategory, VoucherTheme } from "@/lib/gift-voucher-print";
import { cn } from "@/lib/utils";

// The printed voucher, drawn after Martin's A4 sheets (the PDFs printed
// outside the app): four strips per A4 sheet, portrait. Each strip is a
// voucher with a tear-off stub. The front page has the line (hláška), the
// back page the QR and the code; printed double-sided (flip on the long
// edge) the stubs line up, so cutting a strip off and then its stub leaves
// the voucher.
//
// Sizes here are in mm and pt, not the type roles: this is paper with a
// fixed size, and the roles scale with the screen.

type Line = { muted: string; strong: string; body: string };

// Per category: the label pill, its tagline, the line under „Poukaz“, and
// one hláška per theme (as on the PDFs).
const CATEGORIES: Record<
  VoucherCategory,
  { label: string; tagline: string; subtitle: string; lines: Record<VoucherTheme, Line> }
> = {
  masaze: {
    label: "Masáže",
    tagline: "Aby odpočinek nebyl luxus, ale samozřejmost",
    subtitle: "Hodina, kterou strávíš jen pro sebe.",
    lines: {
      svetla: {
        muted: "Pěnový válec je fajn.",
        strong: "Ale ruce profíka jsou jiná liga.",
        body: "Po všech těch trénincích a kilometrech si tvoje svaly zaslouží poctivý servis. Lehni si, vypni hlavu a dopřej nohám i zádům generálku, po které budeš zase v plné polní.",
      },
      tmava: {
        muted: "Tvrdíš, že ta záda přejdou.",
        strong: "Přecházíš je už od roku 2019.",
        body: "Mám tě rád(a), tak beru řešení do vlastních rukou. Tady máš hodinu u člověka, který přesně ví, kde zatlačit, aby to napětí konečně povolilo a ty ses zase zhluboka nadechl(a).",
      },
      odstrizek: {
        muted: "Dárek pro ramena,",
        strong: "která toho letos unesla až dost.",
        body: "Celý rok tu jsi pro ostatní a držíš všechno pohromadě. Teď si na hodinu lehni, zavři oči a užij si klid, teplo a péči, která patří jenom tobě.",
      },
    },
  },
  trenink: {
    label: "Trénink",
    tagline: "Aby pohyb byl hlavně radost a ne povinnost",
    subtitle: "Trenér a plán na míru, pokroky v telefonu.",
    lines: {
      svetla: {
        muted: "Svůj sport máš v malíku.",
        strong: "Teď si k němu přidej sílu, co tě podrží.",
        body: "Klobouk dolů před tím, kolik toho máš odtrénováno. Tady máš druhé oči profíka, se kterým vybuduješ svaly přesně pro všechno, co tě venku baví.",
      },
      tmava: {
        muted: "Seriálový maraton",
        strong: "už máš v malíku.",
        body: "Teď zkusme lehký upgrade. Vím, že do extrémů tě nikdo nedostane, a o ty tady vůbec nejde. Tady máš trenéra, se kterým tě pohyb bude přirozeně bavit a dobije ti baterky na celý týden.",
      },
      odstrizek: {
        muted: "Ať nám na tu šalinu",
        strong: "ještě pár let v klidu doběhneš.",
        body: "Chci tě tu mít v plné síle na všechny společné výlety a plány, co nás ještě čekají. Tady máš prostor jen pro sebe, kde si v klidu a ve svém tempu dobiješ baterky.",
      },
    },
  },
  vyziva: {
    label: "Výživa",
    tagline: "Aby jídlo bylo hlavně radost a ne starost",
    subtitle: "Plán jídla na míru, který se používá každý den.",
    lines: {
      svetla: {
        muted: "Po každém tréninku",
        strong: "bereš naši ledničku útokem.",
        body: "Miluju ten tvůj poctivý apetit i všechny kilometry, co máš v nohách. Tady máš profíka, který ti vyladí palivo na míru tak, aby tělo regenerovalo rychleji a jelo naplno od startu až do cíle.",
      },
      tmava: {
        muted: "Odpoledne tě drží při životě už jen",
        strong: "třetí kafe a silná vůle.",
        body: "Mám tě rád(a), tak ti posílám odborníka, který ti v jídle udělá jasno jednou provždy. Z tvého běžného dne poskládá chutný plán, po kterém ti vydrží šťáva až do večera.",
      },
      odstrizek: {
        muted: "Dobré jídlo je radost.",
        strong: "A já chci, aby ti dělalo radost každý den.",
        body: "Zasloužíš si jíst chutně, v klidu a cítit se po každém jídle lehce a skvěle. Tady máš parťáka, se kterým si talíř vyladíš přesně podle sebe a svého tempa.",
      },
    },
  },
};

// The colors of each theme, per area: the main part and the stub.
type Surface = {
  bg: string;
  text: string;
  muted: string;
  // The quiet first half of a hláška.
  soft: string;
  // A filled pill / numbered circle on this surface.
  pill: string;
  outline: string;
};

const DARK: Surface = {
  bg: "bg-inverse",
  text: "text-inverse-foreground",
  muted: "text-inverse-foreground/70",
  soft: "text-inverse-foreground/50",
  pill: "bg-card text-foreground",
  outline: "border-inverse-foreground/40",
};
const LIGHT: Surface = {
  bg: "bg-background",
  text: "text-foreground",
  muted: "text-muted-foreground",
  soft: "text-foreground/45",
  pill: "bg-inverse text-inverse-foreground",
  outline: "border-foreground/30",
};
const WHITE: Surface = { ...LIGHT, bg: "bg-card" };
const GREY: Surface = { ...LIGHT, bg: "bg-muted" };

const THEMES: Record<VoucherTheme, { main: Surface; stub: Surface; qrFrame: string }> = {
  svetla: { main: LIGHT, stub: WHITE, qrFrame: "bg-inverse text-inverse-foreground" },
  tmava: { main: DARK, stub: GREY, qrFrame: "bg-muted text-foreground" },
  odstrizek: { main: WHITE, stub: DARK, qrFrame: "bg-muted text-foreground" },
};

export type PrintableVoucher = {
  code: string;
  serial: number | null;
  category: VoucherCategory;
  validUntil: string | null;
  dedication: string | null;
  // Not sold yet: the stub walks the buyer through paying for it. A sold
  // one is paid already, the stub says so.
  unsold: boolean;
};

async function qrSrc(code: string) {
  const svg = await QRCode.toString(voucherUrl(code), { type: "svg", margin: 0, errorCorrectionLevel: "M" });
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const STRIP = "relative flex h-[74.25mm] w-[210mm] overflow-hidden";
const STUB_W = "w-[53.5mm] shrink-0";

// The cut line between the stub and the voucher, with the scissors at its
// foot.
function CutLine({ side, surface }: { side: "left" | "right"; surface: Surface }) {
  return (
    <>
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0 border-l border-dashed",
          side === "right" ? "right-0" : "left-0",
          "border-current opacity-60"
        )}
      />
      <Scissors
        aria-hidden
        className={cn(
          "absolute bottom-[2mm] size-[3mm] -rotate-90",
          side === "right" ? "-right-[1.5mm]" : "-left-[1.5mm]",
          surface.text
        )}
      />
    </>
  );
}

function Pill({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-[2.2mm] py-[0.8mm] text-[6.5pt] leading-none font-bold uppercase", className)}>
      {children}
    </span>
  );
}

function FrontStrip({ v, theme }: { v: PrintableVoucher; theme: VoucherTheme }) {
  const { main, stub } = THEMES[theme];
  const line = CATEGORIES[v.category].lines[theme];
  return (
    <div className={STRIP}>
      <div className={cn("relative", STUB_W, stub.bg, stub.text)}>
        {/* Rotated to read bottom to top, like the PDFs. */}
        <div className="absolute top-full left-0 flex h-[53.5mm] w-[74.25mm] origin-top-left -rotate-90 flex-col justify-center gap-[1.8mm] px-[8mm]">
          <Pill className={cn("self-start", stub.pill)}>Poukaz</Pill>
          <p className="font-heading text-[14pt] leading-none font-bold">Dej mě jako dárek!</p>
          <p className={cn("max-w-[48mm] text-[6.5pt] leading-snug", stub.muted)}>
            Co je uvnitř, zjistíš naskenováním QR kódu na druhé straně.
          </p>
        </div>
        <CutLine side="right" surface={stub} />
      </div>
      <div className={cn("flex flex-1 flex-col gap-[3mm] pt-[13mm] pr-[12mm] pl-[7.5mm]", main.bg, main.text)}>
        <p className="font-heading text-[27pt] leading-[1.02] font-bold tracking-tight">
          <span className={main.soft}>{line.muted}</span> {line.strong}
        </p>
        <p className={cn("text-[9pt] leading-snug", main.muted)}>{v.dedication || line.body}</p>
      </div>
    </div>
  );
}

function BackStrip({ v, theme, qr }: { v: PrintableVoucher; theme: VoucherTheme; qr: string }) {
  const { main, stub, qrFrame } = THEMES[theme];
  const category = CATEGORIES[v.category];
  const steps = v.unsold
    ? [
        { text: "Vyber poukaz s vhodnou hláškou" },
        { text: "Vem si ho", pill: true },
        { text: "Naskenuj QR kód" },
        { text: "Vyber, co chceš darovat, a zaplať" },
        { text: "Odstřihni tento proužek" },
        { text: "A poukaz daruj!", pill: true },
      ]
    : [
        { text: "Poukaz je zaplacený", pill: true },
        { text: "Odstřihni tento proužek" },
        { text: "A poukaz daruj!", pill: true },
      ];
  return (
    <div className={STRIP}>
      <div className={cn("flex flex-1 items-center justify-between gap-[4mm] pr-[6mm] pl-[7.5mm]", main.bg, main.text)}>
        <div className="flex flex-col">
          <div className="flex items-center gap-[1.5mm]">
            <Pill className={main.pill}>{category.label}</Pill>
            <span className={cn("rounded-full border px-[2.2mm] py-[0.7mm] text-[6.5pt] leading-none", main.outline)}>
              {category.tagline}
            </span>
          </div>
          <p className="-ml-[0.8mm] font-heading text-[66pt] leading-[1.02] font-bold tracking-tight">Poukaz</p>
          <p className={cn("text-[10pt] leading-snug", main.muted)}>{category.subtitle}</p>
          <div className="mt-[3.5mm] flex items-center gap-[2mm]">
            <Image src="/me.jpeg" alt="" width={64} height={64} className="size-[7mm] rounded-full object-cover" />
            <div className="flex flex-col">
              <span className="text-[9pt] leading-tight font-bold">Martin Pavlovský</span>
              <span className={cn("text-[7pt] leading-tight", main.muted)}>Výživový poradce, kondiční trenér a masér</span>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-center gap-[1.5mm]">
          <div className={cn("flex w-[36mm] flex-col items-center gap-[1.5mm] rounded-[3mm] p-[1.8mm]", qrFrame)}>
            <div className="rounded-[2mm] bg-card p-[3mm]">
              {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG data URL, nothing to optimize */}
              <img src={qr} alt={`QR kód poukazu ${v.code}`} className="size-[26mm]" />
            </div>
            <span className="pb-[0.5mm] text-center text-[6.5pt] leading-tight font-bold">Naskenuj a užij si svůj dárek!</span>
          </div>
          <div className={cn("text-center text-[6.5pt] leading-snug", main.muted)}>
            <div>Web: martinpavlovsky.cz/poukaz</div>
            <div>
              Kód: <span className={cn("font-bold", main.text)}>{v.code}</span>
            </div>
          </div>
        </div>
      </div>
      <div className={cn("relative flex flex-col justify-center gap-[1.6mm] px-[7mm]", STUB_W, stub.bg, stub.text)}>
        <CutLine side="left" surface={stub} />
        <p className="font-heading text-[13pt] leading-none font-bold">Jak na to?</p>
        <ol className="flex flex-col gap-[1.2mm]">
          {steps.map((step, i) => (
            <li key={step.text} className="flex items-center gap-[1.5mm] text-[7.5pt] leading-tight">
              <span className={cn("flex size-[3.8mm] shrink-0 items-center justify-center rounded-full text-[6pt] font-bold", stub.pill)}>
                {i + 1}
              </span>
              {step.pill ? <Pill className={cn("normal-case", stub.pill)}>{step.text}</Pill> : <span>{step.text}</span>}
            </li>
          ))}
        </ol>
        <p className={cn("text-[6pt] leading-snug", stub.muted)}>
          {v.unsold ? "Obdarovaný QR naskenuje znovu a uvidí, co dostal." : "Obdarovaný QR naskenuje a uvidí, co dostal."}
          {v.validUntil && ` Platí do ${formatVoucherDate(v.validUntil)}.`}
          {v.serial != null && <span className="block pt-[0.5mm] opacity-70">{formatVoucherSerial(v.serial)}</span>}
        </p>
      </div>
    </div>
  );
}

function Page({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="voucher-screen-only text-sm text-muted-foreground">{label}</span>
      <article className="voucher-page flex h-[297mm] w-[210mm] shrink-0 flex-col bg-card shadow-lg ring-1 ring-foreground/5 print:shadow-none print:ring-0">
        {children}
      </article>
    </div>
  );
}

function chunk<T>(items: T[], size: number) {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

// Sheets of four: the front page, then the back page, so a double-sided
// print (flip on the long edge) puts every back behind its front.
export async function GiftVoucherSheets({ vouchers, theme }: { vouchers: PrintableVoucher[]; theme: VoucherTheme }) {
  const qrs = new Map(await Promise.all(vouchers.map(async (v) => [v.code, await qrSrc(v.code)] as const)));
  const sheets = chunk(vouchers, 4);
  return (
    <>
      <style>{`
        @page { size: A4 portrait; margin: 0; }
        .voucher-page { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        @media print {
          .voucher-page { break-after: page; }
          .voucher-screen-only { display: none !important; }
        }
      `}</style>
      <div className="flex flex-wrap justify-center gap-8 print:block">
        {sheets.map((sheet, i) => (
          <div key={sheet[0].code} className="contents">
            <Page label={`Arch ${i + 1}: přední strana`}>
              {sheet.map((v) => (
                <FrontStrip key={v.code} v={v} theme={theme} />
              ))}
            </Page>
            <Page label={`Arch ${i + 1}: zadní strana`}>
              {sheet.map((v) => (
                <BackStrip key={v.code} v={v} theme={theme} qr={qrs.get(v.code)!} />
              ))}
            </Page>
          </div>
        ))}
      </div>
    </>
  );
}
