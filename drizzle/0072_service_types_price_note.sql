-- Price note ("po domluvě") and the nutrition/training/massage price list
-- as agreed 2026-10-06. Renames the old "Výživový plán" row to the base
-- "Nutriční plán" and moves the restriction variant onto the slug it
-- semantically owns.
--
-- Idempotent: production got these rows added by hand (SQL Editor) before
-- this migration ever ran there, and local databases already have
-- masaz-60 / treninkovy-plan from drizzle/seed — so every insert skips or
-- updates an existing slug instead of failing on the unique constraint, and
-- the rename only happens when "nutricni-plan" doesn't exist yet.

ALTER TABLE service_types ADD COLUMN IF NOT EXISTS price_note text;

-- Nutriční plán (dříve Výživový plán) — base plan, 2 990 Kč.
UPDATE service_types
SET slug = 'nutricni-plan'
WHERE slug = 'nutricni-plan-s-omezenim'
  AND NOT EXISTS (SELECT 1 FROM service_types WHERE slug = 'nutricni-plan');

UPDATE service_types
SET name = 'Nutriční plán',
    description = 'Plán na míru podle tvého cíle a běžného dne',
    price_cents = 299000,
    price_note = NULL
WHERE slug = 'nutricni-plan';

-- Nutriční plán s výživovým omezením — 3 490 Kč, po domluvě.
INSERT INTO service_types (slug, name, category, description, price_cents, default_mode, duration_minutes, price_note)
VALUES ('nutricni-plan-s-omezenim', 'Nutriční plán s výživovým omezením', 'vyziva',
        'Plán pro specifická omezení, například alergie nebo intolerance', 349000, 'cyclic', NULL, 'po domluvě')
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name,
    description = EXCLUDED.description,
    price_cents = EXCLUDED.price_cents,
    price_note = EXCLUDED.price_note;

-- Tréninkový plán — 1 990 Kč, úvodní konzultace v ceně. Existing rows use
-- either slug (seed: treninkovy-plan); update whichever exists, insert only
-- when neither does, so there's never two "Tréninkový plán" rows.
UPDATE service_types
SET description = 'Plán na doma nebo do posilovny se specifickým cílem a zaměřením. Úvodní konzultace v ceně.',
    price_cents = 199000
WHERE slug IN ('trenink-plan', 'treninkovy-plan');

INSERT INTO service_types (slug, name, category, description, price_cents, default_mode, duration_minutes, price_note)
SELECT 'trenink-plan', 'Tréninkový plán', 'trenink',
       'Plán na doma nebo do posilovny se specifickým cílem a zaměřením. Úvodní konzultace v ceně.', 199000, 'cyclic', NULL, NULL
WHERE NOT EXISTS (SELECT 1 FROM service_types WHERE slug IN ('trenink-plan', 'treninkovy-plan'));

-- Masáže: 30 min 500 Kč, 60 min 900 Kč, 90 min 1 200 Kč.
UPDATE service_types SET price_cents = 50000 WHERE slug = 'masaz-30';

INSERT INTO service_types (slug, name, category, description, price_cents, default_mode, duration_minutes)
VALUES ('masaz-60', 'Masáž 60 minut', 'regenerace', 'Sportovní nebo relaxační masáž', 90000, 'reactive', 60),
       ('masaz-90', 'Masáž 90 minut', 'regenerace', 'Sportovní nebo relaxační masáž', 120000, 'reactive', 90)
ON CONFLICT (slug) DO UPDATE
SET price_cents = EXCLUDED.price_cents,
    duration_minutes = EXCLUDED.duration_minutes;
