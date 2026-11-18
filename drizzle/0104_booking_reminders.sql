-- Reminder e-mail the day before a session (/api/cron/pripominky, run daily
-- by Vercel Cron): set once the reminder went out, so a re-run never sends
-- a second one.
ALTER TABLE "calendar_events" ADD COLUMN "reminder_sent_at" timestamp with time zone;
