"use client";

import { useState, type ComponentType } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarCheck, ClipboardList, GraduationCap, MessageCircle } from "lucide-react";

import { IntakeWizard } from "@/components/client/intake-wizard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { MyAnamnesis } from "@/lib/db/queries/anamnesis";
import { formatDaysAgo } from "@/lib/date";
import { TRAINER_WHATSAPP_URL } from "@/lib/constants";

export type EmptyScheduleContext = {
  needsIntake: boolean;
  hasActivePlan: boolean;
  // Only pass when recent (see client/page.tsx) — an old completed event
  // isn't "what you did last" anymore, it's just history.
  recentEvent: { serviceName: string; daysAgo: number } | null;
  nextRegisteredLecture: { title: string; dateLabel: string } | null;
};

function IconChip({ icon: Icon }: { icon: ComponentType<{ className?: string; strokeWidth?: number }> }) {
  return (
    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
      <Icon className="size-4" strokeWidth={1.5} />
    </div>
  );
}

function WhatsAppButton({ children }: { children: React.ReactNode }) {
  return (
    <Button
      type="button"
      size="xl"
      nativeButton={false}
      render={
        <a href={TRAINER_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" />
      }
    >
      <WhatsAppIcon className="size-4" />
      {children}
    </Button>
  );
}

// The "Zatím nemáš naplánovaný žádný termín" card — instead of one flat
// sentence for everyone, picks the most relevant nudge from data the
// dashboard already fetches. Priority: intake first (the one genuinely
// blocking step), then the freshest signal about the client wins — a
// session that just happened, then an upcoming lecture they're already
// registered for, then "you're mid-plan, nothing urgent." Falls back to
// the original plain sentence when none of those apply.
export function EmptyScheduleCard({
  context,
  anamnesis,
}: {
  context: EmptyScheduleContext;
  anamnesis: MyAnamnesis | null;
}) {
  const router = useRouter();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [wizardOpen, setWizardOpen] = useState(false);
  const { needsIntake, hasActivePlan, recentEvent, nextRegisteredLecture } = context;

  let body: { icon: ComponentType<{ className?: string; strokeWidth?: number }>; description: string; action: React.ReactNode };

  if (needsIntake) {
    body = {
      icon: ClipboardList,
      description: "Ještě jsme spolu nezačali. Vyplň krátký dotazník o sobě — podle něj ti Martin sestaví první plán a domluvíte si úvodní konzultaci.",
      action: (
        <Button type="button" size="xl" onClick={() => setWizardOpen(true)}>
          Vyplnit dotazník
        </Button>
      ),
    };
  } else if (recentEvent) {
    body = {
      icon: CalendarCheck,
      description: `${recentEvent.serviceName} byl ${formatDaysAgo(recentEvent.daysAgo).toLowerCase()}. Chceš na sebe navázat?`,
      action: (
        <Button type="button" size="xl" render={<Link href="/client/terminy" />}>
          Domluvit další termín
        </Button>
      ),
    };
  } else if (nextRegisteredLecture) {
    body = {
      icon: GraduationCap,
      description: `Nejblíž se uvidíte na přednášce — na ${nextRegisteredLecture.title} jsi přihlášená/ý, ${nextRegisteredLecture.dateLabel}. 1:1 termín zatím nemáš, ale klidně nějaký naplánuj.`,
      action: (
        <Button type="button" size="xl" variant="outline" render={<Link href="/client/terminy" />}>
          Domluvit termín
        </Button>
      ),
    };
  } else if (hasActivePlan) {
    body = {
      icon: MessageCircle,
      description: "Pokračuj podle plánu — až budeš chtít probrat postup nebo poladit další krok, napiš.",
      action: <WhatsAppButton>Napsat na WhatsApp</WhatsAppButton>,
    };
  } else {
    body = {
      icon: CalendarCheck,
      description: "Jakmile si něco domluvíš, objeví se to tady.",
      action: (
        <Button type="button" size="xl" render={<Link href="/client/terminy" />}>
          Domluvit termín
        </Button>
      ),
    };
  }

  const Icon = body.icon;

  return (
    <>
      <Card className="rounded-2xl border-dashed">
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <IconChip icon={Icon} />
            <div className="flex flex-col gap-1">
              <h3 className="font-medium text-foreground">Žádný další termín</h3>
              <p className="text-sm text-muted-foreground">{body.description}</p>
            </div>
          </div>
          <div className="flex justify-start">{body.action}</div>
        </CardContent>
      </Card>

      <Sheet open={wizardOpen} onOpenChange={setWizardOpen}>
        <SheetContent side={isDesktop ? "right" : "bottom"} className="w-full gap-0 p-0">
          <SheetTitle className="sr-only">Něco o mě</SheetTitle>
          <IntakeWizard
            existing={anamnesis}
            onSubmitted={() => {
              setWizardOpen(false);
              router.refresh();
            }}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
