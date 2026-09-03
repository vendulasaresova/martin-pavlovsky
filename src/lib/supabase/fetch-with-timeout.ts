const TIMEOUT_MS = 10_000;

// Supabase's clients never time out their own fetch calls. Under a flaky
// network (e.g. a corporate SSL-inspection proxy that silently drops packets
// after the TCP handshake) a stalled request hangs indefinitely instead of
// failing, which is what forces killing and restarting the dev server.
// This makes it fail fast instead.
export function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit) {
  const timeoutSignal = AbortSignal.timeout(TIMEOUT_MS);
  const signal = init?.signal
    ? AbortSignal.any([init.signal, timeoutSignal])
    : timeoutSignal;
  return fetch(input, { ...init, signal });
}
