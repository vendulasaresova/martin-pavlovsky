import { Dumbbell } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatCzechDayMonth, formatCzechTime } from "@/lib/date";
import { SERVICE_ICONS } from "@/lib/service-icons";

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
};

// Shared row for every "list of appointments" spot in the client zone (the
// dashboard's nearest few, and the full upcoming/history lists on
// Termíny) — one visual language so a client doesn't have to re-learn the
// layout depending on which page they're looking at. Icon shape varies by
// service category (trénink/výživa/regenerace); the chip itself stays a
// neutral bg-chip for every category, no per-type color.
export function EventRow({ event }: { event: ClientEvent }) {
  const Icon = SERVICE_ICONS[event.serviceCategory ?? ""] ?? Dumbbell;

  return (
    <Card className="rounded-2xl">
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
              <Icon className="size-4" strokeWidth={1.5} />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-medium text-foreground">
                {formatCzechDayMonth(event.startsAt)}
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {formatCzechTime(event.startsAt)}–{formatCzechTime(event.endsAt)}
              </span>
            </div>
            {event.serviceName && <Badge variant="outline">{event.serviceName}</Badge>}
          </div>
          <div className="flex items-center gap-2">
            {event.status === "cancelled" && (
              <Badge variant="outline" className="border-transparent bg-muted text-muted-foreground">
                Zrušeno
              </Badge>
            )}
          </div>
        </div>

        {event.clientMessage && (
          <div className="relative rounded-xl bg-chip py-2 pl-8 pr-3 pb-7 text-sm italic text-foreground [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-1 [&_ul]:list-disc [&_ul]:pl-5">
            <span
              aria-hidden
              className="pointer-events-none absolute left-2 top-1 font-serif text-3xl not-italic leading-none text-muted-foreground/40"
            >
              „
            </span>
            {/* Authored by the provider via the same RichTextEditor used for
                their own private notes — trusted content, not client input. */}
            <div dangerouslySetInnerHTML={{ __html: event.clientMessage }} />
            {/* Hardcoded until multiple trainers exist. */}
            <span className="absolute bottom-2 right-3 text-xs not-italic text-muted-foreground">
              — Martin
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function EventList({ events }: { events: ClientEvent[] }) {
  return (
    <div className="flex flex-col gap-2">
      {events.map((event) => (
        <EventRow key={event.id} event={event} />
      ))}
    </div>
  );
}
