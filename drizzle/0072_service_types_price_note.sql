-- Price note ("po domluvě") and the nutrition/training/massage price list
-- as agreed 2026-10-06. Renames the old "Výživový plán" row to the base
-- "Nutriční plán" and moves the restriction variant onto the slug it
-- semantically owns.

ALTER TABLE service_types ADD COLUMN price_note text;

-- Nutriční plán (dříve Výživový plán) — base plan, 2 990 Kč.
UPDATE service_types
SET slug = 'nutricni-plan',
    name = 'Nutriční plán',
    description = 'Plán na míru podle tvého cíle a běžného dne',
    price_cents = 299000,
    price_note = NULL
WHERE slug = 'nutricni-plan-s-omezenim';

-- Nutriční plán s výživovým omezením — 3 490 Kč, po domluvě.
INSERT INTO service_types (slug, name, category, description, price_cents, default_mode, duration_minutes, price_note)
VALUES ('nutricni-plan-s-omezenim', 'Nutriční plán s výživovým omezením', 'vyziva',
        'Plán pro specifická omezení, například alergie nebo intolerance', 349000, 'cyclic', NULL, 'po domluvě');

-- Tréninkový plán — 1 990 Kč, úvodní konzultace v ceně.
INSERT INTO service_types (slug, name, category, description, price_cents, default_mode, duration_minutes, price_note)
VALUES ('trenink-plan', 'Tréninkový plán', 'trenink',
        'Plán na doma nebo do posilovny se specifickým cílem a zaměřením. Úvodní konzultace v ceně.', 199000, 'cyclic', NULL, NULL);

-- Masáže: 30 min 500 Kč, 60 min 900 Kč, 90 min 1 200 Kč.
UPDATE service_types SET price_cents = 50000 WHERE slug = 'masaz-30';

INSERT INTO service_types (slug, name, category, description, price_cents, default_mode, duration_minutes)
VALUES ('masaz-60', 'Masáž 60 minut', 'regenerace', 'Sportovní nebo relaxační masáž', 90000, 'reactive', 60),
       ('masaz-90', 'Masáž 90 minut', 'regenerace', 'Sportovní nebo relaxační masáž', 120000, 'reactive', 90);
