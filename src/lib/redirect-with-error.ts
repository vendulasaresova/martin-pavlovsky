import { redirect } from "next/navigation";

// The one error-reporting convention every server action in this app uses:
// redirect back to the page the form lives on with `?error=<message>` (or
// `&error=` when the path already carries its own query string, e.g.
// `?tab=mereni`) so the page can render it. Typed `never`, same as
// `redirect()` itself, so `if (!x) redirectWithError(...)` still narrows
// `x` for the rest of the caller.
export function redirectWithError(path: string, message: string): never {
  const separator = path.includes("?") ? "&" : "?";
  redirect(`${path}${separator}error=${encodeURIComponent(message)}`);
}
