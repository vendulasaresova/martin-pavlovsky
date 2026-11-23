import type { Metadata } from "next";

import { GiftVoucherBuySheet } from "@/components/site/gift-voucher-buy-sheet";
import { GiftVoucherRedeemSheet } from "@/components/site/gift-voucher-redeem-sheet";
import { LinkButton } from "@/design-system/atoms/link-button";
import { TextLink } from "@/design-system/atoms/text-link";
import { PageHero } from "@/design-system/layout/page-hero";
import { Section } from "@/design-system/layout/section";
import { DescriptionList } from "@/design-system/molecules/description-list";
import { TRAINER_PHONE_LABEL, TRAINER_WHATSAPP_URL } from "@/lib/constants";
import { getPublicGiftVoucher, getRedeemedVoucherBooking, getVoucherServices } from "@/lib/db/queries/gift-vouchers";
import { formatCzechDate, formatCzechTime } from "@/lib/date";
import { CalendarDays, Clock, Gift, MapPin } from "lucide-react";
import { formatVoucherDate } from "@/lib/gift-vouchers";
import { formatPrice } from "@/lib/price";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dárkový poukaz",
  robots: { index: false, follow: false },
};

function Contact() {
  return (
    <p className="text-sm text-muted-foreground">
      Nevyhovuje termín nebo je něco jinak? Napiš mi na{" "}
      <TextLink href="mailto:martinpavlovsky@email.cz">e-mail</TextLink>, na{" "}
      <TextLink href={TRAINER_WHATSAPP_URL}>WhatsApp</TextLink> nebo zavolej na {TRAINER_PHONE_LABEL}.
    </p>
  );
}

// Where a voucher's session happens (the same places as the service pages).
function voucherPlace(slug: string | null | undefined) {
  if (!slug) return null;
  if (slug.startsWith("masaz")) return "Cesta integrity, Brno-Jundrov";
  if (slug === "osobni-trenink") return "BlackField gym, náměstí SNP, Brno";
  return "Online, nebo osobně, domluvíme se";
}

// Where a voucher's QR code leads (and the /poukaz code form): what the
// voucher is and the one thing to do with it now. Buy it (a printed voucher
// not sold yet), wait for the payment, use it, or a note that it's used up.
export default async function GiftVoucherDetailPage({ params }: PageProps<"/poukaz/[kod]">) {
  const { kod } = await params;
  const code = decodeURIComponent(kod);
  const [voucher, services] = await Promise.all([getPublicGiftVoucher(code), getVoucherServices()]);

  if (!voucher) {
    return (
      <>
        <PageHero
          eyebrow="Dárkový poukaz"
          title="Tenhle kód neznám."
          lead={`Zkontroluj prosím, jestli je kód ${code} opsaný správně. Kód najdeš pod QR kódem, má tvar MP-26-XXXXX.`}
        >
          <LinkButton href="/poukaz" size="xl" variant="outline">
            Zadat kód znovu
          </LinkButton>
        </PageHero>
        <Section>
          <Contact />
        </Section>
      </>
    );
  }

  const details = [
    voucher.serviceName && {
      label: "Na co platí",
      value: `${voucher.serviceName}${voucher.priceCents != null ? ` · ${formatPrice(voucher.priceCents)}` : ""}`,
    },
    voucher.validUntil && { label: "Platí do", value: formatVoucherDate(voucher.validUntil) },
    voucher.dedication && { label: "Věnování", value: voucher.dedication },
  ].filter((item): item is { label: string; value: string } => !!item);

  const buyServices = services.map(({ id, name, voucherPriceCents }) => ({ id, name, priceCents: voucherPriceCents }));

  if (voucher.status === "inactive") {
    return (
      <>
        <PageHero
          eyebrow={`Poukaz ${voucher.code}`}
          title="Vyber, co chceš darovat."
          lead="Masáž, trénink, nebo výživa. Zaplatíš převodem přes QR kód a jakmile platba dorazí, poukaz začne platit. Pak odstřihni proužek s návodem a poukaz daruj."
        >
          <GiftVoucherBuySheet services={buyServices} code={voucher.code} trigger="Vybrat a zaplatit" />
        </PageHero>
        <Section>
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              Koupil/a jsi ho na místě, třeba ve fitku? Pak ho aktivuji já, stačí mi dát vědět.
            </p>
            <Contact />
          </div>
        </Section>
      </>
    );
  }

  if (voucher.status === "pending_payment") {
    return (
      <>
        <PageHero
          eyebrow={`Poukaz ${voucher.code}`}
          title="Čekám na platbu."
          lead="Jakmile platba dorazí, poukaz aktivuji a bude ho možné uplatnit."
        />
        <Section>
          <div className="flex flex-col gap-6">
            <DescriptionList items={details} />
            <Contact />
          </div>
        </Section>
      </>
    );
  }

  if (voucher.status === "active" && voucher.serviceTypeId && voucher.serviceName) {
    const isPlan = voucher.durationMinutes == null;
    const konzultace = services.find((s) => s.slug === "kontrolni-konzultace");
    const slotServiceTypeId = isPlan ? konzultace?.id : voucher.serviceTypeId;
    return (
      <>
        <PageHero
          eyebrow={`Poukaz ${voucher.code}`}
          title={voucher.serviceName}
          lead={
            isPlan
              ? "Vyber si termín úvodní konzultace, na které spolu plán nastartujeme."
              : "Vyber si termín, který ti vyhovuje. Je zaplacený poukazem."
          }
        >
          {slotServiceTypeId && (
            <GiftVoucherRedeemSheet
              code={voucher.code}
              serviceName={voucher.serviceName}
              slotServiceTypeId={slotServiceTypeId}
              isPlan={isPlan}
              intake={!!voucher.serviceSlug?.startsWith("nutricni-plan")}
              place={voucherPlace(voucher.serviceSlug)}
            />
          )}
          <LinkButton href={`/tisk/poukaz/${voucher.code}`} size="xl" variant="outline">
            Vytisknout poukaz
          </LinkButton>
        </PageHero>
        <Section>
          <div className="flex flex-col gap-6">
            <DescriptionList items={details} />
            <Contact />
          </div>
        </Section>
      </>
    );
  }

  const closed = {
    redeemed: { title: "Tenhle poukaz už je uplatněný.", lead: "Termín je domluvený. Těším se na viděnou." },
    expired: {
      title: "Platnost poukazu vypršela.",
      lead: "Poukaz platil do " + (voucher.validUntil ? formatVoucherDate(voucher.validUntil) : "") + ". Napiš mi, něco vymyslíme.",
    },
    cancelled: { title: "Tenhle poukaz už neplatí.", lead: "Kdyby to byla chyba, napiš mi." },
  } as const;
  const state = closed[voucher.status as keyof typeof closed] ?? closed.cancelled;

  // Redeemed: the recipient is usually back to check when it is.
  const booking = voucher.status === "redeemed" ? await getRedeemedVoucherBooking(voucher.code) : null;
  if (booking) {
    const { upcoming } = booking;
    const isPlan = voucher.durationMinutes == null;
    const place = voucherPlace(voucher.serviceSlug);
    return (
      <>
        <PageHero
          eyebrow={`Poukaz ${voucher.code}`}
          title={upcoming ? "Termín máš rezervovaný." : "Poukaz je využitý."}
          lead={
            upcoming
              ? "Je zaplacený poukazem, nic dalšího neplatíš. Těším se na tebe."
              : "Doufám, že to stálo za to. Kdykoli budeš chtít pokračovat, ozvi se."
          }
        >
          <LinkButton href="/" size="xl" variant="outline">
            Na hlavní stránku
          </LinkButton>
        </PageHero>
        <Section>
          <div className="flex max-w-md flex-col gap-6">
            <div className="rounded-box border border-border p-4">
              <DescriptionList
                layout="icon"
                items={[
                  {
                    label: "Co",
                    value: isPlan ? `${voucher.serviceName} · úvodní konzultace` : (voucher.serviceName ?? "Poukaz"),
                    icon: <Gift />,
                  },
                  { label: "Kdy", value: formatCzechDate(booking.startsAt.toLocaleDateString("en-CA", { timeZone: "Europe/Prague" })), icon: <CalendarDays /> },
                  {
                    label: "Čas",
                    value: `${formatCzechTime(booking.startsAt)}–${formatCzechTime(booking.endsAt)}`,
                    icon: <Clock />,
                  },
                  ...(place ? [{ label: "Kde", value: place, icon: <MapPin /> }] : []),
                ]}
              />
            </div>
            <Contact />
          </div>
        </Section>
      </>
    );
  }

  return (
    <>
      <PageHero eyebrow={`Poukaz ${voucher.code}`} title={state.title} lead={state.lead} />
      <Section>
        <div className="flex flex-col gap-6">
          {details.length > 0 && <DescriptionList items={details} />}
          <Contact />
        </div>
      </Section>
    </>
  );
}
