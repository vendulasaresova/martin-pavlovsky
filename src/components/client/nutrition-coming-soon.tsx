import { Apple, CalendarCheck, ClipboardList, CreditCard } from "lucide-react";

import { BookingSheet } from "@/components/client/booking-sheet";
import { ComingSoonFeatures, ComingSoonStep } from "@/components/client/plan-coming-soon";
import { LinkButton } from "@/design-system/atoms/link-button";
import { PageHeader } from "@/design-system/layout/page-header";
import { ItemList } from "@/design-system/molecules/list-item";
import { formatCzechDayMonth, formatCzechTime } from "@/lib/date";

type BookableConsultation = {
  id: string;
  name: string;
  priceCents: number | null;
  currency: string;
  durationMinutes: number;
};

// The Výživa tab between payment and a published plan (see
// nutritionPlans.publishedAt): instead of no tab at all, the client sees
// that the plan is on its way and what's still needed from them. Each step
// is ticked off from real data, in the order things actually happen:
// payment → anamnéza → konzultace → plan.
export function NutritionComingSoon({
  intakeDone,
  consultation,
  consultationService,
}: {
  intakeDone: boolean;
  consultation: { done: boolean; upcoming: Date | null };
  consultationService: BookableConsultation | null;
}) {
  const consultationDescription = consultation.done
    ? "Probrali jsme tvůj cíl a co od plánu čekáš."
    : consultation.upcoming
      ? `Domluveno na ${formatCzechDayMonth(consultation.upcoming)}, ${formatCzechTime(consultation.upcoming)}.`
      : "Probereme tvůj cíl, návyky a co od plánu čekáš.";

  return (
    <>
      <PageHeader
        title="Výživa"
        description="Tvůj výživový plán připravuju. Tady vidíš, co ještě zbývá, a jakmile bude hotový, najdeš ho přesně tady."
      />

      <ItemList>
        <ComingSoonStep
          done
          icon={<CreditCard strokeWidth={1.5} />}
          title="Zaplaceno"
          description="Platba za výživový plán je připsaná."
        />
        <ComingSoonStep
          done={intakeDone}
          icon={<ClipboardList strokeWidth={1.5} />}
          title="Vstupní anamnéza"
          description={
            intakeDone
              ? "Díky, podle ní plán sestavuju."
              : "Krátký dotazník o tvém zdraví a návycích. Bez něj plán nesestavím."
          }
          action={
            <LinkButton href="/client/anamneza" size="sm">
              Vyplnit
            </LinkButton>
          }
        />
        <ComingSoonStep
          done={consultation.done}
          icon={<CalendarCheck strokeWidth={1.5} />}
          title="Konzultace"
          description={consultationDescription}
          action={
            !consultation.upcoming &&
            consultationService && (
              <BookingSheet
                services={[consultationService]}
                triggerLabel="Rezervovat"
                triggerVariant="outline"
              />
            )
          }
        />
        <ComingSoonStep
          icon={<Apple strokeWidth={1.5} />}
          title="Hotový plán"
          description="Až ho dokončím, dám ti vědět e-mailem i tady v aplikaci."
        />
      </ItemList>

      <ComingSoonFeatures
        items={[
          "Denní cíl energie, bílkovin, sacharidů a tuků",
          "Jídla rozvržená do dne s potravinami a porcemi",
          "Recepty a náhrady, když ti něco nechutná",
          "Průvodce, jak s plánem pracovat",
        ]}
      />
    </>
  );
}
