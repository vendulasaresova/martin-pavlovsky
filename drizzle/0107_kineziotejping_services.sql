-- The two bookable kineziotejping services. Each blocks 30 minutes in the
-- calendar (a bit of room between clients), while the web says „cca 20 min“
-- for one area and „cca 30 min“ for more. Names match services-content.ts's
-- offers exactly: that's how the web's „Objednat“ button finds them
-- (public-order-map.ts).
INSERT INTO "public"."service_types" ("slug", "name", "category", "default_mode", "price_cents", "duration_minutes")
VALUES
  ('kineziotejping-jedna-partie', 'Tejpování jedné partie', 'kineziotejping', 'reactive', 35000, 30),
  ('kineziotejping-vice-partii', 'Tejpování více partií', 'kineziotejping', 'reactive', 55000, 30)
ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
-- Open it wherever masáže can already be booked (same place, Cesta
-- integrity); Martin can change any block in the calendar afterwards.
UPDATE "public"."availability_windows"
SET "categories" = array_append("categories", 'kineziotejping'::"public"."service_category")
WHERE 'regenerace' = ANY("categories") AND NOT ('kineziotejping' = ANY("categories"));
