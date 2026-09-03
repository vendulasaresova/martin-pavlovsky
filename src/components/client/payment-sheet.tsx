"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { confirmMockPayment, startPayment } from "@/app/client/platby/actions";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Eyebrow } from "@/components/ui/eyebrow";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

function formatPrice(cents: number, currency: string) {
  return `${(cents / 100).toLocaleString("cs-CZ")} ${currency}`;
}

// Mock Stripe Checkout — no real account exists yet (see .env.local.example),
// so this simulates the flow instead of embedding real Stripe Elements or
// redirecting anywhere: opening the drawer calls startPayment() to create a
// real 'pending' row (server-validated price, see create_client_payment in
// the 0026 migration), and the "Zaplatit" button below calls
// confirmMockPayment() to settle it. The fake card fields are purely
// cosmetic — nothing typed into them is read or sent anywhere.
export function PaymentSheet({
  assignmentId,
  serviceName,
  priceCents,
  currency,
  triggerClassName,
}: {
  assignmentId: string;
  serviceName: string;
  priceCents: number;
  currency: string;
  triggerClassName?: string;
}) {
  const router = useRouter();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [open, setOpen] = useState(false);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    setError(null);
    if (!next) {
      setPaymentId(null);
      return;
    }
    startTransition(async () => {
      const result = await startPayment(assignmentId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setPaymentId(result.paymentId);
    });
  }

  function handleConfirm() {
    if (!paymentId) return;
    setError(null);
    startTransition(async () => {
      const result = await confirmMockPayment(paymentId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOpen(false);
      setPaymentId(null);
      router.refresh();
    });
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger
        render={
          <Button
            type="button"
            size="sm"
            className={cn("h-auto px-3.5 py-2 text-sm", triggerClassName)}
          />
        }
      >
        Zaplatit
      </SheetTrigger>
      <SheetContent
        side={isDesktop ? "right" : "bottom"}
        className="w-full gap-0 p-0 data-[side=right]:sm:max-w-md"
      >
        <SheetTitle className="sr-only">Platba za {serviceName}</SheetTitle>
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex shrink-0 flex-col gap-2 border-b py-4 pr-12 pl-6">
            <Eyebrow>Platba</Eyebrow>
            <h1 className="text-lg font-medium tracking-tight text-foreground">
              {serviceName}
            </h1>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-6">
            <div className="flex flex-col gap-6">
              <p className="rounded-lg bg-accent px-3 py-2 text-xs text-accent-foreground">
                Testovací platba — Stripe účet zatím není napojený, tohle je
                simulace. Nic z formuláře níže se nikam neodesílá.
              </p>

              <div className="flex items-center justify-between border-b pb-4">
                <span className="text-sm text-muted-foreground">Částka</span>
                <span className="text-lg font-medium tracking-tight">
                  {formatPrice(priceCents, currency)}
                </span>
              </div>

              <div aria-hidden="true" className="flex flex-col gap-3 opacity-60">
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">Číslo karty</span>
                  <div className="rounded-md border px-3 py-2 text-sm text-muted-foreground">
                    4242 4242 4242 4242
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="flex flex-1 flex-col gap-1.5">
                    <span className="text-sm font-medium">Platnost</span>
                    <div className="rounded-md border px-3 py-2 text-sm text-muted-foreground">
                      12/28
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5">
                    <span className="text-sm font-medium">CVC</span>
                    <div className="rounded-md border px-3 py-2 text-sm text-muted-foreground">
                      123
                    </div>
                  </div>
                </div>
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
          </div>

          <div className="shrink-0 border-t px-6 py-4">
            <Button
              type="button"
              className="w-full"
              disabled={!paymentId || isPending}
              onClick={handleConfirm}
            >
              {isPending ? "Zpracovávám…" : "Zaplatit (mock)"}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
