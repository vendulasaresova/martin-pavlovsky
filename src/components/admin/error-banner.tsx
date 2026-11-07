"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { Alert } from "@/design-system/molecules/alert";

function ErrorBannerInner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const errorParam = searchParams.get("error");

  const [message, setMessage] = useState(errorParam);
  // Tracks the last errorParam we've reacted to, so a fresh `?error=` (new
  // redirectWithError call) can update `message` by adjusting state during
  // render — the React-recommended alternative to setState-in-an-effect —
  // instead of via a useEffect.
  const [seenErrorParam, setSeenErrorParam] = useState(errorParam);
  if (errorParam !== seenErrorParam) {
    setSeenErrorParam(errorParam);
    if (errorParam) setMessage(errorParam);
  }

  // Strip `error` from the URL as soon as it's read, independent of the
  // `message` state above that actually renders it — most server actions
  // here only revalidatePath() on success rather than redirecting, so
  // without this a later successful action would re-render the page
  // against the same URL and the stale error would look like it still
  // applies. Idempotent: once the param is gone, errorParam is null and
  // the effect no-ops on every subsequent run.
  useEffect(() => {
    if (!errorParam) return;
    const params = new URLSearchParams(searchParams);
    params.delete("error");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }, [errorParam, pathname, router, searchParams]);

  if (!message) return null;

  return <Alert onDismiss={() => setMessage(null)}>{message}</Alert>;
}

// Renders the `?error=` message a server action sets via redirectWithError()
// (see src/lib/redirect-with-error.ts), dismissibly and without it lingering
// past whatever caused it — see ErrorBannerInner for why that needs a URL
// rewrite, not just local state. Self-wraps in Suspense so call sites don't
// need to (useSearchParams requires one).
export function ErrorBanner() {
  return (
    <Suspense fallback={null}>
      <ErrorBannerInner />
    </Suspense>
  );
}
