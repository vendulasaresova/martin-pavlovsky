"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  CONSENT_OPEN_EVENT,
  openConsentSettings,
  useConsent,
  writeConsent,
} from "@/lib/consent";

// Bottom consent bar for the public site's analytics (see analytics.tsx).
// Shown until the visitor decides, and again whenever the footer's
// "Nastavení cookies" link fires CONSENT_OPEN_EVENT. Accept and reject are
// deliberately the same size and variant — the Czech DPA (ÚOOÚ) treats a
// visually weaker "reject" as invalid consent. Renders nothing on the server
// and on the first client render (localStorage isn't readable there), so no
// hydration mismatch and no flash for visitors who already chose.
export function CookieConsent() {
  const consent = useConsent();
  const [reopened, setReopened] = useState(false);

  useEffect(() => {
    const onOpen = () => setReopened(true);
    window.addEventListener(CONSENT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, onOpen);
  }, []);

  // undefined = still hydrating, don't flash the bar at people who chose.
  const open = consent === null || (consent !== undefined && reopened);
  if (!open) return null;

  function choose(analytics: boolean) {
    writeConsent(analytics);
    setReopened(false);
  }

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Souhlas s cookies"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-2xl rounded-3xl border border-border bg-background p-5 text-foreground shadow-lg sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <p className="font-medium">Můžu měřit, jak web používáš?</p>
          <p className="text-sm text-muted-foreground">
            Chci vědět, co ti na webu pomáhá a kde se zasekneš. Používám k
            tomu Google Analytics a Microsoft Clarity a zapnu je jen s tvým
            souhlasem. Rozmyslet si to můžeš kdykoli v patičce.{" "}
            <Link href="/cookies" className="underline underline-offset-2">
              Víc o cookies
            </Link>
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            type="button"
            size="xl"
            className="flex-1 sm:flex-none"
            onClick={() => choose(false)}
          >
            Odmítnout
          </Button>
          <Button
            type="button"
            size="xl"
            className="flex-1 sm:flex-none"
            onClick={() => choose(true)}
          >
            Přijmout
          </Button>
        </div>
      </div>
    </div>
  );
}

// Footer link that reopens the bar — withdrawing consent has to be as easy
// as giving it.
export function CookieSettingsLink({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={openConsentSettings}
      className={className}
    >
      Nastavení cookies
    </button>
  );
}
