"use client";

import { useEffect, useState } from "react";

// Same 24h window the booking RPC itself uses to stop holding an unpaid
// slot (see the 0084 migration's "AND NOT (deposit_amount_cents IS NOT
// NULL AND paid_at IS NULL AND created_at < now() - interval '24 hours')"
// exclusion) — purely informational here, never authoritative: the actual
// release happens live in that query the moment it's asked, not on a timer
// this component runs.
const HOLD_HOURS = 24;

function formatRemaining(ms: number) {
  const totalMinutes = Math.max(0, Math.round(ms / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  return `${hours} h ${minutes} min`;
}

// Ticks down to when this booking's hold on its slot expires if nobody
// confirms the payment — a stale one past that point doesn't disappear or
// auto-cancel (the row just stops blocking the slot in future availability
// checks, see above), so it keeps counting past zero into "vypršela" rather
// than unmounting itself.
export function BookingHoldCountdown({ createdAt }: { createdAt: string }) {
  const deadline = new Date(createdAt).getTime() + HOLD_HOURS * 60 * 60 * 1000;
  const [remaining, setRemaining] = useState(() => deadline - Date.now());

  useEffect(() => {
    const id = setInterval(() => setRemaining(deadline - Date.now()), 30_000);
    return () => clearInterval(id);
  }, [deadline]);

  if (remaining <= 0) {
    return (
      <span className="text-xs text-destructive">
        Platnost držení vypršela, místo je volné pro další zájemce
      </span>
    );
  }

  return (
    <span className="text-xs text-muted-foreground">
      Místo se uvolní za {formatRemaining(remaining)}, pokud platba nedorazí
    </span>
  );
}
