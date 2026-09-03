CREATE TYPE "public"."service_category" AS ENUM('trenink', 'vyziva', 'regenerace');--> statement-breakpoint
ALTER TABLE "service_types" ADD COLUMN "category" "service_category";--> statement-breakpoint
ALTER TABLE "service_types" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "service_types" ADD COLUMN "price_cents" integer;--> statement-breakpoint
ALTER TABLE "calendar_events" DROP COLUMN "price_paid_cents";--> statement-breakpoint
ALTER TABLE "calendar_events" DROP COLUMN "is_paid";--> statement-breakpoint

-- Repurpose the 3 original broad service_types in place (preserves their id,
-- so existing assignments/events keep pointing at a sensible catalog entry)
-- and fill in the rest of the fixed price list. See chat: "Cena bude v
-- systemu vsude stejna" — price now lives only on the catalog row, and admin
-- forms select from it instead of typing a price by hand.
UPDATE "service_types" SET
  slug = 'treninkovy-plan',
  name = 'Tréninkový plán',
  category = 'trenink',
  description = 'Individuální tréninkový plán šitý na míru',
  price_cents = 195000
WHERE slug = 'trenink';--> statement-breakpoint

UPDATE "service_types" SET
  slug = 'nutricni-plan-na-miru',
  name = 'Nutriční plán na míru',
  category = 'vyziva',
  description = 'Individuální výživový plán šitý na míru',
  price_cents = 265000
WHERE slug = 'vyziva';--> statement-breakpoint

UPDATE "service_types" SET
  slug = 'masaz-60',
  name = 'Masáž 60 minut',
  category = 'regenerace',
  description = 'Sportovní nebo relaxační masáž',
  price_cents = 100000
WHERE slug = 'masaz';--> statement-breakpoint

INSERT INTO "service_types" (slug, name, category, description, price_cents, default_mode) VALUES
  ('vstupni-konzultace', 'Vstupní konzultace', 'vyziva', 'Anamnéza + InBody + 45 min online analýza', 80000, 'reactive'),
  ('kontrolni-konzultace', 'Kontrolní konzultace', 'vyziva', '30 min online + InBody měření', 50000, 'reactive'),
  ('nutricni-plan-s-omezenim', 'Nutriční plán s omezením', 'vyziva', 'Výživový plán pro specifické dietní požadavky', 320000, 'cyclic'),
  ('analyza-doplnku-stravy', 'Analýza doplňků stravy', 'vyziva', 'Analýza toho, co dává a nedává smysl v tvém případě suplementovat', 50000, 'reactive'),
  ('osobni-trenink', 'Osobní trénink', 'trenink', '60 minut společně v gymu', 60000, 'reactive'),
  ('inbody-mereni', 'InBody měření', 'regenerace', 'Přesná analýza tělesného složení', 30000, 'reactive'),
  ('masaz-30', 'Masáž 30 minut', 'regenerace', 'Sportovní nebo relaxační masáž', 65000, 'reactive');--> statement-breakpoint

ALTER TABLE "service_types" ALTER COLUMN "category" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "service_types" ALTER COLUMN "price_cents" SET NOT NULL;
