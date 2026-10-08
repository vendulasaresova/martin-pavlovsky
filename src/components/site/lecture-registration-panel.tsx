"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";

import { registerForLecturePublic } from "@/app/actions";
import {
  confirmMockLecturePayment,
  payForLectureRegistration,
  registerForLecture,
} from "@/app/client/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { track } from "@/lib/analytics";

// The registration + (optional) payment card on the public lecture detail
// page (/prednasky/[id]) — replaces what used to be a dialog triggered from
// the card grid. Two registration paths, same as the old dialog and the
// client zone's one-click button: a logged-in client registers with one
// click (registerForLecture, session-scoped), everyone else leaves
// name/email/phone (registerForLecturePublic, finds-or-creates the client
// by email). Paying online is a client-zone perk, same boundary every other
// payment in this app already draws (mock Stripe checkout, see
// client/platby/actions.ts) — a signed-out registrant sees a "pay at the
// venue or sign in" note instead of a payment form, rather than this
// inventing a separate anonymous-payment path.
export function LectureRegistrationPanel({
  lectureId,
  isPaidLecture,
  priceLabel,
  isLoggedIn,
  initialRegistered,
  initialPaid,
  registrationClosed,
}: {
  lectureId: string;
  // Pre-formatted (not raw priceCents) so this client component never has
  // to import formatLecturePrice from lib/db/queries/lectures — that module
  // pulls in next/headers via lib/supabase/server, which can't be bundled
  // for the browser (see NextLecture/LecturesGrid for the same split).
  isPaidLecture: boolean;
  priceLabel: string;
  isLoggedIn: boolean;
  initialRegistered: boolean;
  initialPaid: boolean;
  registrationClosed: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [registered, setRegistered] = useState(initialRegistered);
  const [paid, setPaid] = useState(initialPaid);
  const [paymentId, setPaymentId] = useState<string | null>(null);

  function handleOneClickRegister() {
    setError(null);
    startTransition(async () => {
      const result = await registerForLecture(lectureId);
      if (!result.ok) {
        track("lecture_error", {
          lecture_id: lectureId,
          logged_in: true,
          error: result.error,
        });
        setError(result.error);
        return;
      }
      track("lecture_register", { lecture_id: lectureId, logged_in: true });
      setRegistered(true);
      router.refresh();
    });
  }

  function handlePublicSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await registerForLecturePublic({
        lectureId,
        name: String(formData.get("name") ?? ""),
        email: String(formData.get("email") ?? ""),
        phone: String(formData.get("phone") ?? ""),
      });
      if (!result.ok) {
        track("lecture_error", {
          lecture_id: lectureId,
          logged_in: false,
          error: result.error,
        });
        setError(result.error);
        return;
      }
      track("lecture_register", { lecture_id: lectureId, logged_in: false });
      setRegistered(true);
    });
  }

  function handleStartPayment() {
    setError(null);
    startTransition(async () => {
      const result = await payForLectureRegistration(lectureId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setPaymentId(result.paymentId);
    });
  }

  function handleConfirmPayment() {
    if (!paymentId) return;
    setError(null);
    startTransition(async () => {
      const result = await confirmMockLecturePayment(lectureId, paymentId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setPaid(true);
      setPaymentId(null);
      router.refresh();
    });
  }

  if (registrationClosed) {
    return (
      <p className="text-sm text-muted-foreground">
        Registrace na tuhle akci už bohužel skončila.
      </p>
    );
  }

  if (!registered) {
    return (
      <div className="flex flex-col gap-4">
        {isLoggedIn ? (
          <Button
            type="button"
            size="xl"
            className="w-full"
            disabled={isPending}
            onClick={handleOneClickRegister}
          >
            {isPending ? "Registruji…" : "Zaregistrovat se"}
          </Button>
        ) : (
          <form
            action={handlePublicSubmit}
            data-clarity-mask="true"
            className="flex flex-col gap-3"
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lecture-reg-name">Jméno</Label>
              <Input id="lecture-reg-name" name="name" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lecture-reg-email">E-mail</Label>
              <Input id="lecture-reg-email" name="email" type="email" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lecture-reg-phone">Telefon (nepovinné)</Label>
              <Input id="lecture-reg-phone" name="phone" type="tel" />
            </div>
            <Button type="submit" size="xl" className="w-full" disabled={isPending}>
              {isPending ? "Odesílám…" : "Zaregistrovat se"}
            </Button>
          </form>
        )}
        {error && (
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    );
  }

  // Registered, free lecture — nothing left to do.
  if (!isPaidLecture) {
    return (
      <Badge variant="wine" className="w-fit">
        <CheckCircle2 className="size-3.5" strokeWidth={1.75} />
        Přihlášeno — těšíme se na tebe!
      </Badge>
    );
  }

  // Registered, paid lecture, already settled.
  if (paid) {
    return (
      <Badge variant="wine" className="w-fit">
        <CheckCircle2 className="size-3.5" strokeWidth={1.75} />
        Přihlášeno a zaplaceno
      </Badge>
    );
  }

  // Registered, paid lecture, unpaid, no session to pay through.
  if (!isLoggedIn) {
    return (
      <div className="flex flex-col gap-2">
        <Badge variant="wine" className="w-fit">
          <CheckCircle2 className="size-3.5" strokeWidth={1.75} />
          Registrace přijata
        </Badge>
        <p className="text-sm text-muted-foreground">
          Platbu online nabízíme po přihlášení do klientské zóny — jinak
          stačí uhradit na místě.
        </p>
      </div>
    );
  }

  // Registered, paid lecture, unpaid, logged in — mock checkout.
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-dashed border-border p-4">
      <Badge variant="wine" className="w-fit">
        <CheckCircle2 className="size-3.5" strokeWidth={1.75} />
        Registrace přijata
      </Badge>
      <p className="rounded-lg bg-accent px-3 py-2 text-xs text-accent-foreground">
        Testovací platba — Stripe účet zatím není napojený, tohle je
        simulace.
      </p>
      <div className="flex items-center justify-between border-b border-border pb-3">
        <span className="text-sm text-muted-foreground">Částka</span>
        <span className="text-lg font-medium tracking-tight">
          {priceLabel}
        </span>
      </div>
      {!paymentId ? (
        <Button
          type="button"
          size="xl"
          className="w-full"
          disabled={isPending}
          onClick={handleStartPayment}
        >
          {isPending ? "Připravuji…" : "Zaplatit"}
        </Button>
      ) : (
        <Button
          type="button"
          size="xl"
          className="w-full"
          disabled={isPending}
          onClick={handleConfirmPayment}
        >
          {isPending ? "Zpracovávám…" : "Zaplatit (mock)"}
        </Button>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
