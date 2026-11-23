-- Produkce: kineziotejping jako vlastní kategorie a dvě rezervovatelné služby
-- (migrace 0106 + 0107). Spustit v Supabase SQL editoru PŘED pushem kódu.
-- Krok 1 musí proběhnout samostatně (novou hodnotu enumu nejde použít ve
-- stejné transakci, ve které vznikla), krok 2 pak v transakci.

-- Krok 1
ALTER TYPE "public"."service_category" ADD VALUE IF NOT EXISTS 'kineziotejping';

-- Krok 2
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
