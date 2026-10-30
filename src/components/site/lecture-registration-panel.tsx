"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";

import { registerForLecturePublic } from "@/app/actions";
import { registerForLecture } from "@/app/client/actions";
import { PaymentSheet } from "@/components/client/payment-sheet";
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
// payment in this app already draws — real bank QR + the provider
// confirming it by hand (PaymentSheet/RecordPaymentDialog, 0099 migration),
// same as every other service, not a separate mock checkout just for
// lectures. A signed-out registrant sees a "pay at the venue or sign in"
// note instead of a payment form, rather than this inventing a separate
// anonymous-payment path.
export function LectureRegistrationPanel({
  lectureId,
  lectureTitle,
  isPaidLecture,
  priceCents,
  isLoggedIn,
  initialRegistered,
  initialPaid,
  registrationClosed,
  qrDataUrl,
}: {
  lectureId: string;
  lectureTitle: string;
  isPaidLecture: boolean;
  // Raw cents, not pre-formatted — PaymentSheet formats it itself, same
  // as every other service's payment sheet.
  priceCents: number | null;
  isLoggedIn: boolean;
  initialRegistered: boolean;
  initialPaid: boolean;
  registrationClosed: boolean;
  // Pre-rendered server-side (paymentQrDataUrl, same as ClientPaymentsSection)
  // — set only when there's actually something to pay: registered, paid
  // lecture, logged in, not already paid. Null otherwise, including every
  // case where the panel never reaches the payment branch below.
  qrDataUrl: string | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [registered, setRegistered] = useState(initialRegistered);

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
  if (initialPaid) {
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
          Online zaplatíš po přihlášení do klientské zóny. Jinak stačí
          zaplatit na místě.
        </p>
      </div>
    );
  }

  // Registered, paid lecture, unpaid, logged in — same real bank QR every
  // other service uses (PaymentSheet handles the "jakmile platbu uvidíme,
  // potvrdíme ji" messaging itself).
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-dashed border-border p-4">
      <Badge variant="wine" className="w-fit">
        <CheckCircle2 className="size-3.5" strokeWidth={1.75} />
        Registrace přijata
      </Badge>
      {qrDataUrl && priceCents != null && (
        <PaymentSheet
          serviceName={lectureTitle}
          priceCents={priceCents}
          currency="CZK"
          qrDataUrl={qrDataUrl}
          triggerClassName="w-full"
        />
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
