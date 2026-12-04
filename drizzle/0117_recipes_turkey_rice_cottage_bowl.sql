-- Two more recipes for the shared library (see 0114), dictated by Martin
-- 2026-12-04: mleté krůtí s rýží (oběd, večeře) and a cottage bowl
-- (snídaně). Skipped when a recipe with the same title is already there.
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order)
SELECT
  ARRAY['Oběd', 'Večeře'], 'Mleté krůtí s rýží a zeleninou', 'Rychlé jídlo z jedné pánve, které zvládneš i po práci.', 20, 'cibule, česnek, paprika, cuketa, sójová omáčka, mletá paprika, sůl, pepř', NULL,
  '["Rýži propláchni a uvař podle návodu na obalu.", "Cibuli a česnek nasekej, papriku a cuketu nakrájej na kostičky.", "Na pánvi rozehřej olej a cibuli orestuj dosklovata.", "Přidej mleté maso, rozdrob ho vařečkou a opékej zhruba 5 minut, dokud nezbělá.", "Přidej zeleninu a česnek, okořeň a duste 5 minut. Nakonec zakápni sójovou omáčkou.", "Podávej s rýží."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Krůtí prsa' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'mleté krůtí maso'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Rýže' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'rýže'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olej')),
  2, 53
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_recipe_library" WHERE client_id IS NULL AND title = 'Mleté krůtí s rýží a zeleninou');--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order)
SELECT
  ARRAY['Snídaně'], 'Cottage bowl s vajíčkem a avokádem', 'Slaná miska na snídani, sytá a hotová za deset minut.', 10, 'cherry rajčata, okurka, rukola nebo polníček, pažitka, sůl, pepř, chilli vločky', NULL,
  '["Vejce uvař natvrdo nebo naměkko a oloupej ho.", "Rajčata rozpůl, okurku nakrájej a dej je s rukolou do misky.", "Přidej cottage, rozpůlené vejce a avokádo nakrájené na plátky.", "Osol, opepři a posyp pažitkou a chilli vločkami.", "Podávej s pečivem, klidně opečeným."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Cottage light' LIMIT 1), 'slot', 'Bílkoviny', 'share', 0.6667, 'label', 'cottage light'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Vejce' LIMIT 1), 'slot', 'Bílkoviny', 'share', 0.3333, 'label', 'vejce'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Celozrnné pečivo' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnné pečivo'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Avokádo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'avokádo')),
  1, 54
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_recipe_library" WHERE client_id IS NULL AND title = 'Cottage bowl s vajíčkem a avokádem');
