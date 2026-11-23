-- Produkce, KROK 2 ze 2: spusť až po kroku 1, jako nový dotaz.
BEGIN;
INSERT INTO "public"."service_types" ("slug", "name", "category", "default_mode", "price_cents", "duration_minutes")
VALUES
  ('kineziotejping-jedna-partie', 'Tejpování jedné partie', 'kineziotejping', 'reactive', 35000, 30),
  ('kineziotejping-vice-partii', 'Tejpování více partií', 'kineziotejping', 'reactive', 55000, 30)
ON CONFLICT ("slug") DO NOTHING;

UPDATE "public"."availability_windows"
SET "categories" = array_append("categories", 'kineziotejping'::"public"."service_category")
WHERE 'regenerace' = ANY("categories") AND NOT ('kineziotejping' = ANY("categories"));
COMMIT;

-- Kontrola: mají se vypsat 2 řádky.
SELECT name, category, duration_minutes, price_cents FROM "public"."service_types" WHERE category = 'kineziotejping';
