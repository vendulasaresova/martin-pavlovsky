-- A booked osobní trénink carries its own content: a copy of a past
-- training or of a plán (a training_plans row with source_plan_id set),
-- with its cviky/série and, after the session, the actual lifted sets.
-- Replaces the per-date planner client_training_schedule (and its weekly
-- recurrence), which is dropped below: a training is real only when booked.
ALTER TABLE "calendar_events" ADD COLUMN "training_plan_id" uuid
  REFERENCES "training_plans"("id") ON DELETE SET NULL;--> statement-breakpoint

-- Keep what the planner held where it matters: a planned day whose copy
-- lands on the same Prague date as a non-cancelled training booking of the
-- same client moves onto that booking, so its logged sets stay in the
-- client's diary. Planned days without a booking are dropped with the table
-- (their training_plans copies remain, just unlinked).
UPDATE public.calendar_events e
SET training_plan_id = s.training_plan_id
FROM public.client_training_schedule s
JOIN public.training_plans p ON p.id = s.training_plan_id
JOIN public.service_types st ON true
WHERE e.client_id = s.client_id
  AND (e.starts_at AT TIME ZONE 'Europe/Prague')::date = s.date
  AND e.status <> 'cancelled'
  AND e.training_plan_id IS NULL
  AND p.source_plan_id IS NOT NULL
  AND st.id = e.service_type_id
  AND st.category = 'trenink';--> statement-breakpoint

-- What a série actually felt like (RPE), logged next to the lifted weight
-- and reps; the planned RPE stays in rpe_from/rpe_to as the target.
ALTER TABLE "training_plan_sets" ADD COLUMN IF NOT EXISTS "actual_rpe" text;--> statement-breakpoint

-- Standing poznámky per client per cvik, shown on every booked training
-- with that cvik (plány keep their own per-cvik notes): one "private" (the
-- trainer's own, never readable by the client, enforced by RLS below) and
-- one "client" (a vzkaz shown to the client in their training diary).
CREATE TABLE IF NOT EXISTS "client_exercise_notes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "client_id" uuid NOT NULL REFERENCES "clients"("id") ON DELETE CASCADE,
  "exercise_name" text NOT NULL,
  "audience" text DEFAULT 'private' NOT NULL CHECK ("audience" IN ('private', 'client')),
  "note" text NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "client_exercise_notes_client_exercise_audience_unique" UNIQUE ("client_id", "exercise_name", "audience")
);--> statement-breakpoint
ALTER TABLE "client_exercise_notes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP POLICY IF EXISTS "client_exercise_notes_all_provider" ON "client_exercise_notes";--> statement-breakpoint
CREATE POLICY "client_exercise_notes_all_provider" ON "client_exercise_notes" AS PERMISSIVE FOR ALL TO "authenticated"
  USING (client_id in (select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())))
  WITH CHECK (client_id in (select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())));--> statement-breakpoint
DROP POLICY IF EXISTS "client_exercise_notes_select_client" ON "client_exercise_notes";--> statement-breakpoint
CREATE POLICY "client_exercise_notes_select_client" ON "client_exercise_notes" AS PERMISSIVE FOR SELECT TO "authenticated"
  USING (client_id = current_client_id() AND audience = 'client');--> statement-breakpoint

-- Seed it from notes already written on booked trainings' cviky: per client
-- and cvik, the one from the latest training.
INSERT INTO public.client_exercise_notes (client_id, exercise_name, audience, note)
SELECT DISTINCT ON (e.client_id, ex.name) e.client_id, ex.name, 'private', ex.notes
FROM public.calendar_events e
JOIN public.training_plan_days d ON d.plan_id = e.training_plan_id
JOIN public.training_plan_exercises ex ON ex.day_id = d.id
WHERE e.client_id IS NOT NULL AND ex.notes IS NOT NULL AND btrim(ex.notes) <> ''
ORDER BY e.client_id, ex.name, e.starts_at DESC
ON CONFLICT (client_id, exercise_name, audience) DO NOTHING;--> statement-breakpoint

DROP TABLE IF EXISTS public.client_training_schedule;--> statement-breakpoint
DROP TYPE IF EXISTS public.time_of_day;
