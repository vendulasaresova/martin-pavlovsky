"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { registerForLecturePublic } from "@/app/actions";
import { registerForLecture } from "@/app/client/actions";
import { PaymentSheet } from "@/components/client/payment-sheet";
import { Button } from "@/design-system/atoms/button";
import { Input } from "@/design-system/atoms/input";
import { track } from "@/lib/analytics";
import { Field } from "@/design-system/molecules/field";
import { Alert } from "@/design-system/molecules/alert";
import { StatusBadge } from "@/design-system/molecules/status-badge";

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
            loading={isPending} loadingText="Registruji…"
            onClick={handleOneClickRegister}
          >
            Zaregistrovat se
          </Button>
        ) : (
          <form
            action={handlePublicSubmit}
            data-clarity-mask="true"
            className="flex flex-col gap-3"
          >
            <Field label="Jméno" htmlFor="lecture-reg-name">
              <Input id="lecture-reg-name" name="name" required />
            </Field>
            <Field label="E-mail" htmlFor="lecture-reg-email">
              <Input id="lecture-reg-email" name="email" type="email" required />
            </Field>
            <Field label="Telefon (nepovinné)" htmlFor="lecture-reg-phone">
              <Input id="lecture-reg-phone" name="phone" type="tel" />
            </Field>
            <Button type="submit" size="xl" className="w-full" loading={isPending} loadingText="Odesílám…">
              Zaregistrovat se
            </Button>
          </form>
        )}
        {error && (
          <Alert>
            {error}
          </Alert>
        )}
      </div>
    );
  }

  // Registered, free lecture — nothing left to do.
  if (!isPaidLecture) {
    return (
      <StatusBadge status="confirmed" className="w-fit">Přihlášeno, těšíme se na tebe!</StatusBadge>
    );
  }

  // Registered, paid lecture, already settled.
  if (initialPaid) {
    return (
      <StatusBadge status="confirmed" className="w-fit">Přihlášeno a zaplaceno</StatusBadge>
    );
  }

  // Registered, paid lecture, unpaid, no session to pay through.
  if (!isLoggedIn) {
    return (
      <div className="flex flex-col gap-2">
        <StatusBadge status="confirmed" className="w-fit">Registrace přijata</StatusBadge>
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
    <div className="flex flex-col gap-4 rounded-box border border-dashed border-border p-4">
      <StatusBadge status="confirmed" className="w-fit">Registrace přijata</StatusBadge>
      {qrDataUrl && priceCents != null && (
        <PaymentSheet
          serviceName={lectureTitle}
          priceCents={priceCents}
          currency="CZK"
          qrDataUrl={qrDataUrl}
          triggerClassName="w-full"
        />
      )}
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
