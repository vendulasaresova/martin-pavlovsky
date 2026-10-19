-- Service catalog brought in line with the rewritten /cenik (2026-10). Data
-- only, matched by slug, so a row missing in some environment is simply
-- skipped. Replaces the manual admin edits that would otherwise have to be
-- clicked through on production after launch.

-- Osobní trénink: 700 Kč / 75 min. duration_minutes drives the calendar
-- slot length, so this also makes bookings 75 minutes long.
UPDATE public.service_types
SET price_cents = 70000,
    duration_minutes = 75,
    description = '75 minut společně v gymu'
WHERE slug = 'osobni-trenink';--> statement-breakpoint

-- Úvodní setkání: a ~15 min online call (created through the admin, not by
-- a migration, hence no row in local seeds).
UPDATE public.service_types
SET duration_minutes = 15
WHERE slug = 'uvodni-setkani';--> statement-breakpoint

UPDATE public.service_types
SET description = 'Klasická a sportovní masáž'
WHERE slug IN ('masaz-30', 'masaz-60', 'masaz-90');--> statement-breakpoint

UPDATE public.service_types
SET description = 'Anamnéza, InBody měření v ceně a 45 min konzultace online nebo osobně'
WHERE slug = 'vstupni-konzultace';--> statement-breakpoint

UPDATE public.service_types
SET description = 'InBody měření v ceně a 30 min konzultace online nebo osobně'
WHERE slug = 'kontrolni-konzultace';--> statement-breakpoint

-- Fixed price now, no more "po domluvě".
UPDATE public.service_types
SET description = 'Plán pro specifická omezení, například laktózovou intoleranci, bezlepkovou stravu nebo veganství',
    price_note = NULL
WHERE slug = 'nutricni-plan-s-omezenim';--> statement-breakpoint

UPDATE public.service_types
SET description = 'Plán na doma nebo do posilovny se specifickým cílem a zaměřením. Vstupní konzultace v ceně.'
WHERE slug = 'trenink-plan';
