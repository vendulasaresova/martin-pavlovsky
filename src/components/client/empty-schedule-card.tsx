import { type ComponentType } from "react";
import { CalendarCheck, GraduationCap, MessageCircle } from "lucide-react";

import { WhatsAppIcon } from "@/design-system/atoms/whatsapp-icon";
import { formatDaysAgo } from "@/lib/date";
import { TRAINER_WHATSAPP_URL } from "@/lib/constants";
import { LinkButton } from "@/design-system/atoms/link-button";
import { EmptyState } from "@/design-system/molecules/empty-state";

export type EmptyScheduleContext = {
  hasActivePlan: boolean;
  // Only pass when recent (see client/page.tsx) — an old completed event
  // isn't "what you did last" anymore, it's just history.
  recentEvent: { serviceName: string; daysAgo: number } | null;
  nextRegisteredLecture: { title: string; dateLabel: string } | null;
};

function WhatsAppButton({ children }: { children: React.ReactNode }) {
  return (
    <LinkButton
      href={TRAINER_WHATSAPP_URL}
      size="xl"
    >
      <WhatsAppIcon className="size-4" />
      {children}
    </LinkButton>
  );
}

// The "Zatím nemáš naplánovaný žádný termín" card — instead of one flat
// sentence for everyone, picks the most relevant nudge from data the
// dashboard already fetches. Priority: the freshest signal about the
// client wins — a session that just happened, then an upcoming lecture
// they're already registered for, then "you're mid-plan, nothing urgent."
// Falls back to the original plain sentence when none of those apply.
// Deliberately doesn't handle "needs intake" anymore — that's the one
// genuinely blocking step, which outranks everything here, so it gets its
// own full-width spot above the whole dashboard instead (IntakePromptCard,
// client/page.tsx) rather than competing for attention as just another
// card in this list.
export function EmptyScheduleCard({ context }: { context: EmptyScheduleContext }) {
  const { hasActivePlan, recentEvent, nextRegisteredLecture } = context;

  let body: { icon: ComponentType<{ className?: string; strokeWidth?: number }>; description: string; action: React.ReactNode };

  if (recentEvent) {
    body = {
      icon: CalendarCheck,
      description: `${recentEvent.serviceName} byl ${formatDaysAgo(recentEvent.daysAgo).toLowerCase()}. Chceš na sebe navázat?`,
      action: (
        <LinkButton href="/client/terminy" size="xl">
          Domluvit další termín
        </LinkButton>
      ),
    };
  } else if (nextRegisteredLecture) {
    body = {
      icon: GraduationCap,
      description: `Nejblíž se uvidíte na přednášce — na ${nextRegisteredLecture.title} jsi přihlášená/ý, ${nextRegisteredLecture.dateLabel}. 1:1 termín zatím nemáš, ale klidně nějaký naplánuj.`,
      action: (
        <LinkButton href="/client/terminy" size="xl" variant="outline">
          Domluvit termín
        </LinkButton>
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
        <LinkButton href="/client/terminy" size="xl">
          Domluvit termín
        </LinkButton>
      ),
    };
  }

  const Icon = body.icon;

  return (
    <EmptyState
      variant="card"
      icon={<Icon className="size-4" strokeWidth={1.5} />}
      title="Žádný další termín"
      action={body.action}
    >
      {body.description}
    </EmptyState>
  );
}
