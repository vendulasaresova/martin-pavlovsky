"use client";

import { useState } from "react";
import { Dumbbell } from "lucide-react";

import { cancelMyBooking } from "@/app/client/actions";
import { Badge } from "@/design-system/atoms/badge";
import { Button } from "@/design-system/atoms/button";
import { ConfirmDialog } from "@/design-system/organisms/confirm-dialog";
import { formatCzechDayMonth, formatCzechTime } from "@/lib/date";
import { SERVICE_ICONS } from "@/lib/service-icons";
import { IconChip } from "@/design-system/atoms/icon-chip";
import { ItemList, ListItem } from "@/design-system/molecules/list-item";
import { Alert } from "@/design-system/molecules/alert";
import { StatusBadge } from "@/design-system/molecules/status-badge";

export type ClientEvent = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  status: string;
  clientMessage: string | null;
  serviceName: string | null;
  serviceCategory: string | null;
  priceCents: number | null;
  currency: string | null;
  // Whether this booking still needs a payment to be confirmed, and (if
  // so) whether it's already landed — mirrors cancelMyBooking's own
  // amountPaid logic (client/actions.ts) so the cancel-confirmation copy
  // here never drifts from what the server will actually refund.
  depositAmountCents: number | null;
  paidAt: Date | null;
};

function formatPrice(cents: number, currency: string) {
  return `${(cents / 100).toLocaleString("cs-CZ")} ${currency}`;
}

const STORNO_FEE_CENTS = 20000;
const LATE_CANCELLATION_HOURS = 24;

// Shared row for every "list of appointments" spot in the client zone (the
// dashboard's nearest few, and the full upcoming/history lists on
// Termíny) — one visual language so a client doesn't have to re-learn the
// layout depending on which page they're looking at. Icon shape varies by
// service category (trénink/výživa/regenerace); the chip itself stays a
// neutral bg-chip for every category, no per-type color.
// `faded` greys out a past appointment, same as the admin's client detail
// (ClientMeetingsPanel) does — a cancelled one is greyed out either way.
export function EventRow({ event, faded = false }: { event: ClientEvent; faded?: boolean }) {
  const Icon = SERVICE_ICONS[event.serviceCategory ?? ""] ?? Dumbbell;
  // Captured once rather than read directly during render (Date.now() is
  // impure) — same pattern as ClientMeetingsPanel's own `now`.
  const [now] = useState(() => Date.now());
  // Cancelling is self-contained to the event's own data (status + time),
  // not the `faded` prop a caller happens to pass — same row works
  // correctly wherever it's rendered (dashboard's "nearest" list included)
  // without that caller having to know this rule too.
  const canCancel = event.status !== "cancelled" && event.startsAt.getTime() > now;
  // Same 24h/200 Kč rule cancelMyBooking itself applies (client/actions.ts)
  // — recomputed here only to word the confirmation accurately before the
  // client commits to it, never trusted over what the server actually does.
  const isLate = event.startsAt.getTime() - now < LATE_CANCELLATION_HOURS * 60 * 60 * 1000;
  const amountPaid = event.paidAt ? (event.depositAmountCents ?? 0) : 0;
  const currency = event.currency ?? "CZK";
  const cancelDescription = (() => {
    const base = `${event.serviceName ?? "Termín"} · ${formatCzechDayMonth(event.startsAt)}, ${formatCzechTime(event.startsAt)}`;
    if (amountPaid <= 0) return base;
    if (isLate) {
      const refund = Math.max(amountPaid - STORNO_FEE_CENTS, 0);
      return refund > 0
        ? `${base}. Méně než 24 hodin předem — záloha ${formatPrice(STORNO_FEE_CENTS, currency)} propadá jako storno, zbytek (${formatPrice(refund, currency)}) ti vrátíme.`
        : `${base}. Méně než 24 hodin předem — ${formatPrice(STORNO_FEE_CENTS, currency)} propadá jako storno poplatek.`;
    }
    return `${base}. Vrátíme ti celou zaplacenou částku (${formatPrice(amountPaid, currency)}).`;
  })();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const cancelled = event.status === "cancelled";
  const hasExtra = Boolean(error || notice || event.clientMessage);

  return (
    <ListItem
      muted={faded || cancelled}
      leading={
        <IconChip>
          <Icon className="size-4" strokeWidth={1.5} />
        </IconChip>
      }
      title={formatCzechDayMonth(event.startsAt)}
      meta={event.serviceName && <Badge variant="outline">{event.serviceName}</Badge>}
      description={`${formatCzechTime(event.startsAt)}–${formatCzechTime(event.endsAt)}`}
      trailing={
        (cancelled || canCancel) && (
          <>
            {cancelled && <StatusBadge status="cancelled" />}
            {canCancel && (
              <ConfirmDialog
                trigger={<Button type="button" variant="ghost" size="sm" />}
                title="Zrušit tenhle termín?"
                description={cancelDescription}
                confirmLabel="Zrušit termín"
                cancelLabel="Nechat termín"
                onConfirm={async () => {
                  setError(null);
                  setNotice(null);
                  const result = await cancelMyBooking(event.id);
                  if (!result.ok) {
                    setError(result.error);
                    return;
                  }
                  setNotice(
                    result.refundCents > 0
                      ? `Zrušeno. Vrátíme ti ${formatPrice(result.refundCents, currency)}.`
                      : amountPaid > 0
                        ? `Zrušeno. Záloha ${formatPrice(STORNO_FEE_CENTS, currency)} propadá jako storno poplatek.`
                        : "Zrušeno."
                  );
                }}
              >
                Zrušit
              </ConfirmDialog>
            )}
          </>
        )
      }
    >
      {hasExtra && (
        <div className="flex flex-col gap-3">
          {error && <Alert>{error}</Alert>}
          {notice && <p className="text-sm text-muted-foreground">{notice}</p>}
          {event.clientMessage && (
            <div className="rounded-xl bg-chip px-3 py-2 text-sm italic text-foreground [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:inline [&_ul]:list-disc [&_ul]:pl-5">
              {'"'}
              {/* Authored by the provider via the same RichTextEditor used for
                  their own private notes — trusted content, not client input. */}
              <span dangerouslySetInnerHTML={{ __html: event.clientMessage }} />
              {'"'}
              {/* Hardcoded until multiple trainers exist. */}
              <span className="ml-3 not-italic text-muted-foreground">— Martin</span>
            </div>
          )}
        </div>
      )}
    </ListItem>
  );
}

export function EventList({ events }: { events: ClientEvent[] }) {
  return (
    <ItemList>
      {events.map((event) => (
        <EventRow key={event.id} event={event} />
      ))}
    </ItemList>
  );
}
