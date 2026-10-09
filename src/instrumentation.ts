// The whole app assumes Europe/Prague wall-clock time (see lib/date.ts):
// day boundaries built from "YYYY-MM-DDT00:00:00", times rendered with
// toLocale*String, availability windows stored as plain times. Vercel runs
// functions in UTC and doesn't let a project set TZ itself, so without
// this every server-rendered time showed up 1–2 hours early (a 12:00
// availability window offered as 10:00 in summer). Node re-reads
// process.env.TZ on assignment, and register() runs before the server
// handles its first request, so setting it here covers every server render.
export function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    process.env.TZ = "Europe/Prague";
  }
}
