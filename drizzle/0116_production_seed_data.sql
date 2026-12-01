-- Production was missing data that local databases get from drizzle/seed/
-- (never run there), found 2026-12-01:
--   1. the food catalog (nutrition_foods) was empty: nutrition plans had no
--      foods and none of the 53 recipes (0114) could be matched to its foods;
--   2. the exercise library (exercise_library) was empty;
--   3. the tréninkový plán service was still "treninkovy-plan" (migration
--      0012) while the code and later migrations (0077, 0102) use
--      "trenink-plan", so a bought tréninkový plán gave no access.
-- Safe to run anywhere, any number of times: every insert skips a row that
-- already exists (by id, or the same name), the rename only happens while
-- the old slug is there, and recipes are only re-linked where a food is
-- missing.
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '6e516b69-ec8e-4f06-a760-57443fe4d0da', 'Bílkoviny', 'Kuřecí prsa', 0, 106, 23, 0, 0, 1.5, 0.3, 0, 0.05, 'dlaň', 100, 'Maso'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '6e516b69-ec8e-4f06-a760-57443fe4d0da' OR (name = 'Kuřecí prsa' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '59e83dc9-3b99-4e81-aa8d-d92215c57b4d', 'Bílkoviny', 'Tuňák ve vlastní šťávě', 0, 118, 26.5, 0.25, 0.25, 1.25, 0.6, 0, 0.9, 'konzerva (pevný podíl)', 120, 'Ryby'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '59e83dc9-3b99-4e81-aa8d-d92215c57b4d' OR (name = 'Tuňák ve vlastní šťávě' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '24f24052-99af-4831-a7e1-72da4bfa11a0', 'Bílkoviny', 'Vaječné bílky', 1, 50, 10.2, 1.1, 1.1, 0.5, 0.5, 0, 0.4, 'bílek', 33, 'Vejce'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '24f24052-99af-4831-a7e1-72da4bfa11a0' OR (name = 'Vaječné bílky' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '37abaf8c-941e-41c4-9972-53a14b4375cf', 'Bílkoviny', 'Tvarůžky', 2, 127, 29, 1.2, 0.4, 0.5, 0.3, 0, 4, 'kus', 20, 'Sýry'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '37abaf8c-941e-41c4-9972-53a14b4375cf' OR (name = 'Tvarůžky' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '5061c62e-37e0-4d4c-8c7a-f78dc0a25753', 'Bílkoviny', 'Odtučněný tvaroh', 3, 67, 11.7, 4, 4, 0.3, 0.15, 0, 0.1, 'lžíce', 20, 'Mléčné výrobky'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '5061c62e-37e0-4d4c-8c7a-f78dc0a25753' OR (name = 'Odtučněný tvaroh' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'b6c84b42-2159-4a17-8744-e1f0dcf84815', 'Bílkoviny', 'Skyr 0%', 4, 64, 12, 3.5, 3.5, 0.2, 0.2, 0, 0.09, 'kelímek', 150, 'Mléčné výrobky'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'b6c84b42-2159-4a17-8744-e1f0dcf84815' OR (name = 'Skyr 0%' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '51f74a6c-1996-4407-944a-15851859dc18', 'Bílkoviny', 'Kuřecí šunka >90%', 5, 88, 19.3, 0.5, 0.4, 1.3, 0.4, 0, 2, 'plátek', 20, 'Šunka'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '51f74a6c-1996-4407-944a-15851859dc18' OR (name = 'Kuřecí šunka >90%' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'e0615518-00ab-430c-bb10-597cdfd68e11', 'Bílkoviny', 'Řecký jogurt', 6, 57, 10, 3.5, 2.7, 0.3, 0.2, 0, 0.1, 'kelímek', 150, 'Mléčné výrobky'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'e0615518-00ab-430c-bb10-597cdfd68e11' OR (name = 'Řecký jogurt' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '232443a4-c625-4869-8fe9-df85072a2d3b', 'Bílkoviny', 'Vepřová šunka >90%', 7, 110, 18.9, 0.8, 0.1, 3.2, 0.8, 0, 1.5, 'plátek', 20, 'Šunka'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '232443a4-c625-4869-8fe9-df85072a2d3b' OR (name = 'Vepřová šunka >90%' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'd2355cad-ca8b-4f0c-ad99-8ca48fd37849', 'Bílkoviny', 'Cottage light', 8, 80, 11, 2.3, 2.3, 2.3, 1.7, 0, 0.8, 'lžíce', 20, 'Mléčné výrobky'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'd2355cad-ca8b-4f0c-ad99-8ca48fd37849' OR (name = 'Cottage light' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '097227f7-fef4-4a78-8f3a-cd98741838ce', 'Bílkoviny', 'Mozzarella Light', 9, 165, 19, 2, 1, 9, 6.3, 0, 0.7, 'kus (balení)', 125, 'Sýry'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '097227f7-fef4-4a78-8f3a-cd98741838ce' OR (name = 'Mozzarella Light' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '56b55048-56e4-42e0-905f-35fb34ae4b44', 'Bílkoviny', 'Polotučný tvaroh 4%', 10, 94, 10.5, 3.8, 3.7, 4, 2.7, 0, 0.1, 'lžíce', 20, 'Mléčné výrobky'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '56b55048-56e4-42e0-905f-35fb34ae4b44' OR (name = 'Polotučný tvaroh 4%' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '2e9822aa-ec80-46cd-b36d-cc49c2fc4fc9', 'Bílkoviny', 'Eidam 20%', 11, 235, 32, 2, 2, 11, 7.2, 0, 1.3, 'plátek', 20, 'Sýry'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '2e9822aa-ec80-46cd-b36d-cc49c2fc4fc9' OR (name = 'Eidam 20%' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'fa324b28-7607-473d-9ffd-44862f781a89', 'Bílkoviny', 'Eidam 30%', 12, 260, 28.5, 0.5, 0.5, 16, 10, 0, 1.7, 'plátek', 20, 'Sýry'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'fa324b28-7607-473d-9ffd-44862f781a89' OR (name = 'Eidam 30%' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '1d024124-a647-429b-9ffb-991cec1f6543', 'Bílkoviny', 'Parmezán / Grana Padano', 13, 378, 31, 0.6, 0, 28, 20, 0, 1.4, 'lžíce nastrouhaného', 10, 'Sýry'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '1d024124-a647-429b-9ffb-991cec1f6543' OR (name = 'Parmezán / Grana Padano' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'bb1770c6-b1fc-48ac-bb3b-493fb57906d4', 'Bílkoviny', 'Řecký jogurt 5%', 14, 100, 8.4, 4.6, 4.4, 5.3, 3.5, 0, 0.09, 'kelímek', 150, 'Mléčné výrobky'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'bb1770c6-b1fc-48ac-bb3b-493fb57906d4' OR (name = 'Řecký jogurt 5%' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '178edf94-bc15-4e69-a9aa-1e474986730f', 'Bílkoviny', 'Cottage', 15, 100, 11.5, 2.5, 2.5, 6, 4, 0, 0.9, 'lžíce', 20, 'Mléčné výrobky'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '178edf94-bc15-4e69-a9aa-1e474986730f' OR (name = 'Cottage' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '66ff3cd2-b094-4138-acc4-d36841d6e063', 'Bílkoviny', 'Vejce', 16, 150, 12.5, 0.6, 0.3, 11.2, 3.3, 0, 0.3, 'kus', 55, 'Vejce'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '66ff3cd2-b094-4138-acc4-d36841d6e063' OR (name = 'Vejce' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '0930838f-02b2-420c-8fef-c8a4281162b6', 'Bílkoviny', 'Kefírové mléko', 17, 40, 3.3, 4, 3.8, 1, 0.6, 0, 0.1, 'sklenice', 250, 'Mléčné výrobky'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '0930838f-02b2-420c-8fef-c8a4281162b6' OR (name = 'Kefírové mléko' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'dfb5f62a-1edb-4094-af4a-235079dd0fca', 'Bílkoviny', 'Plnotučný tvaroh 8,4%', 18, 133, 8.9, 3.4, 3.4, 9, 6.2, 0, 0.1, 'lžíce', 20, 'Mléčné výrobky'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'dfb5f62a-1edb-4094-af4a-235079dd0fca' OR (name = 'Plnotučný tvaroh 8,4%' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'fd1028d3-f24b-4948-af65-3689297385ed', 'Bílkoviny', 'Cheddar', 19, 415, 25, 0, 0, 35, 22, 0, 1.8, 'plátek', 20, 'Sýry'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'fd1028d3-f24b-4948-af65-3689297385ed' OR (name = 'Cheddar' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '2cc49d67-217e-4730-a730-b8021641ace3', 'Bílkoviny', 'Krůtí prsa', 20, 105, 24, 0, 0, 1, 0.25, 0, 0.05, 'dlaň', 100, 'Maso'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '2cc49d67-217e-4730-a730-b8021641ace3' OR (name = 'Krůtí prsa' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'c4a9cc91-213a-48b3-aa00-7582869157e1', 'Bílkoviny', 'Treska', 21, 68, 15, 0.5, 0.5, 0.4, 0.2, 0, 0, 'dlaň', 100, 'Ryby'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'c4a9cc91-213a-48b3-aa00-7582869157e1' OR (name = 'Treska' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'ddcbc99c-3629-4aa9-bb78-4bdccc293f53', 'Bílkoviny', 'Candát', 22, 83, 19, 0, 0, 1, 0.5, 0, 0, 'dlaň', 100, 'Ryby'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'ddcbc99c-3629-4aa9-bb78-4bdccc293f53' OR (name = 'Candát' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '4d32eecc-bb75-4671-929f-047f2fc0ee1f', 'Bílkoviny', 'Králičí maso', 23, 170, 25, 0.26, 0, 7, 2.4, 0, 0, 'dlaň', 100, 'Maso'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '4d32eecc-bb75-4671-929f-047f2fc0ee1f' OR (name = 'Králičí maso' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'a97dcd7d-c7d6-40b9-ba57-a765ede17dfe', 'Bílkoviny', 'Hovězí zadní', 24, 135, 21, 0, 0, 5, 2.5, 0, 0.5, 'dlaň', 100, 'Maso'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'a97dcd7d-c7d6-40b9-ba57-a765ede17dfe' OR (name = 'Hovězí zadní' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '338d2f49-aecb-429f-9224-1de16d8db9db', 'Bílkoviny', 'Vepřová panenka', 25, 115, 20, 0, 0, 3.5, 1.8, 0, 0.12, 'dlaň', 100, 'Maso'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '338d2f49-aecb-429f-9224-1de16d8db9db' OR (name = 'Vepřová panenka' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'f501f73d-fb0f-40d0-a2aa-53ca08bcf40c', 'Bílkoviny', 'Kuřecí stehenní řízek', 26, 135, 20, 0, 0, 6, 2.5, 0, 0.2, 'dlaň', 100, 'Maso'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'f501f73d-fb0f-40d0-a2aa-53ca08bcf40c' OR (name = 'Kuřecí stehenní řízek' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'ea525347-cc8a-4d75-827e-7f81a0c1ef7c', 'Bílkoviny', 'Hovězí kýta', 27, 127, 22, 0.1, 0, 4, 2, 0, 0.05, 'dlaň', 100, 'Maso'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'ea525347-cc8a-4d75-827e-7f81a0c1ef7c' OR (name = 'Hovězí kýta' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '198b8fc2-21dc-4a25-8ad0-3cadd9112935', 'Bílkoviny', 'Pstruh', 28, 140, 19, 0, 0, 8, 2.1, 0, 0, 'dlaň', 100, 'Ryby'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '198b8fc2-21dc-4a25-8ad0-3cadd9112935' OR (name = 'Pstruh' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '7e23b201-3023-4fc4-83d2-7d72811c1789', 'Bílkoviny', 'Losos', 29, 195, 21, 0, 0, 11, 3, 0, 0.1, 'dlaň', 100, 'Ryby'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '7e23b201-3023-4fc4-83d2-7d72811c1789' OR (name = 'Losos' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'eee1af88-f212-41d7-aa73-839ecdd406db', 'Bílkoviny', 'Tofu', 30, 148, 16, 2, 1, 8, 2, 2, 0, 'dlaň', 100, 'Rostlinné'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'eee1af88-f212-41d7-aa73-839ecdd406db' OR (name = 'Tofu' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'ffdc2b59-1257-4ad1-8f1d-fc4b3a579e37', 'Bílkoviny', 'Tempeh', 31, 185, 19, 8, 2.5, 9, 2, 2.5, 0.1, 'dlaň', 100, 'Rostlinné'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'ffdc2b59-1257-4ad1-8f1d-fc4b3a579e37' OR (name = 'Tempeh' AND macro = 'Bílkoviny'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'a725f25a-5fec-48ca-bc41-b04a384ea22a', 'Sacharidy', 'Bobule, citrusy a peckovice (Meloun vodní, Jahody, Citron, Broskev, Ostružiny, Nektarinka, Grep, Papája, Meruňky, Švestky, Pomeranč, Maliny)', 0, 41, 0.9, 10.2, 6.9, 0.3, 0, 2.4, NULL, NULL, NULL, 'Ovoce'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'a725f25a-5fec-48ca-bc41-b04a384ea22a' OR (name = 'Bobule, citrusy a peckovice (Meloun vodní, Jahody, Citron, Broskev, Ostružiny, Nektarinka, Grep, Papája, Meruňky, Švestky, Pomeranč, Maliny)' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'dc58d1fd-c069-4b8b-90dd-8cec0e091c2d', 'Sacharidy', 'Mléko 1,5%', 1, 45, 3.2, 4.7, 4.7, 1.5, 0.9, 0, 0.12, 'sklenice', 250, 'Mléčné výrobky'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'dc58d1fd-c069-4b8b-90dd-8cec0e091c2d' OR (name = 'Mléko 1,5%' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '2a9a9361-07ad-4a80-ab50-415843372937', 'Sacharidy', 'Klasické a tropické ovoce (Ananas, Mandarinka, Jablko, Borůvky, Kiwi, Granátové jablko, Mango, Hruška)', 2, 61, 0.7, 14.4, 10.8, 0.3, 0, 2.5, NULL, NULL, NULL, 'Ovoce'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '2a9a9361-07ad-4a80-ab50-415843372937' OR (name = 'Klasické a tropické ovoce (Ananas, Mandarinka, Jablko, Borůvky, Kiwi, Granátové jablko, Mango, Hruška)' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '6e015722-a782-40f0-bc72-23f7f635b3e7', 'Sacharidy', 'Brambory', 3, 79, 2, 17, 1.3, 0.2, 0, 1.7, 0, 'kus', 150, 'Přílohy'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '6e015722-a782-40f0-bc72-23f7f635b3e7' OR (name = 'Brambory' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '5ba727e7-3c12-473e-ac72-0eb2dc009059', 'Sacharidy', 'Sladké a exotické ovoce (Fíky, Třešně, Hroznové víno, Banán, Marakuja)', 4, 81, 1.2, 18.9, 14, 0.4, 0, 4, NULL, NULL, NULL, 'Ovoce'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '5ba727e7-3c12-473e-ac72-0eb2dc009059' OR (name = 'Sladké a exotické ovoce (Fíky, Třešně, Hroznové víno, Banán, Marakuja)' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '360349c4-05a0-46a4-a6da-c2ff9d07cc74', 'Sacharidy', 'Batáty', 5, 81, 1.5, 18, 5.5, 0.2, 0, 2.9, 0, 'kus', 130, 'Přílohy'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '360349c4-05a0-46a4-a6da-c2ff9d07cc74' OR (name = 'Batáty' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '81e1702c-b9b2-4685-a083-c553cf787354', 'Sacharidy', 'Gnocci', 6, 152, 4.2, 32, 0.2, 0.5, 0.2, 0, 0.97, 'hrst', 60, 'Přílohy'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '81e1702c-b9b2-4685-a083-c553cf787354' OR (name = 'Gnocci' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '8e066c04-e83a-43a9-b8ba-283e22c9e67b', 'Sacharidy', 'Žitný chléb', 7, 240, 7, 44, 2, 2, 1, 5, 1.2, 'plátek', 25, 'Pečivo'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '8e066c04-e83a-43a9-b8ba-283e22c9e67b' OR (name = 'Žitný chléb' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '0d6f14e9-af48-438c-9a3a-a3a1c5c6ff0e', 'Sacharidy', 'Celozrnné pečivo', 8, 255, 10, 53, 5, 2, 1, 6, 1.2, 'kus', 50, 'Pečivo'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '0d6f14e9-af48-438c-9a3a-a3a1c5c6ff0e' OR (name = 'Celozrnné pečivo' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'dae21f88-da02-4a74-92fd-dfdf5caa6937', 'Sacharidy', 'Celozrnný toustový chléb', 9, 260, 9, 45, 3, 4, 0.4, 6, 1, 'plátek', 25, 'Pečivo'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'dae21f88-da02-4a74-92fd-dfdf5caa6937' OR (name = 'Celozrnný toustový chléb' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'ddaef82c-cd3e-48b0-881f-1d7263e80d71', 'Sacharidy', 'Tortilla celozrnná', 10, 289, 9.3, 46.8, 3, 6, 1, 2.8, 1, 'kus', 50, 'Pečivo'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'ddaef82c-cd3e-48b0-881f-1d7263e80d71' OR (name = 'Tortilla celozrnná' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '8fa96163-adf0-4312-87c2-93f9d9a5e9d8', 'Sacharidy', 'Knäckebrot', 11, 336, 9.5, 50, 2, 2, 0.4, 19, 1, 'kus', 10, 'Pečivo'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '8fa96163-adf0-4312-87c2-93f9d9a5e9d8' OR (name = 'Knäckebrot' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '9fe54024-30f5-4f88-9dfd-7528b6528bd1', 'Sacharidy', 'Těstoviny kukuřičné', 12, 345, 6, 79, 1, 0.8, 0, 2.5, 0, 'lžíce (syrové)', 20, 'Přílohy'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '9fe54024-30f5-4f88-9dfd-7528b6528bd1' OR (name = 'Těstoviny kukuřičné' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'b82f3fd5-bfc1-411a-95b5-4f111f1efaa4', 'Sacharidy', 'Rýže', 13, 346, 7.1, 79, 0, 0.2, 0, 1.5, 0, 'lžíce (syrové)', 20, 'Přílohy'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'b82f3fd5-bfc1-411a-95b5-4f111f1efaa4' OR (name = 'Rýže' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'c778e53d-cf6b-4aeb-8af5-e046c78eb283', 'Sacharidy', 'Kukuřičné chlebíčky', 14, 351, 9, 76.5, 0.6, 2.9, 1.3, 5.1, 0, 'kus', 9, 'Pečivo'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'c778e53d-cf6b-4aeb-8af5-e046c78eb283' OR (name = 'Kukuřičné chlebíčky' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '8251715b-7b89-4bb7-a398-8c905a7b1919', 'Sacharidy', 'Kuskus', 15, 354, 13, 68, 3, 2, 0.2, 7, 0, 'lžíce (syrové)', 20, 'Přílohy'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '8251715b-7b89-4bb7-a398-8c905a7b1919' OR (name = 'Kuskus' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'a8c43e6a-2132-4dc8-84de-cd84924c6071', 'Sacharidy', 'Těstoviny rýžové', 16, 354, 4.5, 83, 2.2, 0.5, 0.2, 0.6, 0, 'lžíce (syrové)', 20, 'Přílohy'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'a8c43e6a-2132-4dc8-84de-cd84924c6071' OR (name = 'Těstoviny rýžové' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '48a671c3-ab62-41bd-82de-b8fa875f6b03', 'Sacharidy', 'Bulgur', 17, 356, 11.5, 71, 0.4, 1.7, 0.2, 10, 0, 'lžíce (syrové)', 20, 'Přílohy'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '48a671c3-ab62-41bd-82de-b8fa875f6b03' OR (name = 'Bulgur' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '2250ab8e-1e2e-4b42-a8ec-2cea1f538128', 'Sacharidy', 'Těstoviny', 18, 365, 12, 72, 3, 1.5, 0.4, 3, 0, 'lžíce (syrové)', 20, 'Přílohy'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '2250ab8e-1e2e-4b42-a8ec-2cea1f538128' OR (name = 'Těstoviny' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '3d83d73a-51b2-428e-ba35-2eb1f95acfbe', 'Sacharidy', 'Quinoa', 19, 368, 14, 64, 3, 6, 0.45, 7.5, 0, 'lžíce (syrové)', 20, 'Přílohy'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '3d83d73a-51b2-428e-ba35-2eb1f95acfbe' OR (name = 'Quinoa' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '0553884b-9898-4276-ad27-9269e0d77718', 'Sacharidy', 'Ovesné vločky', 20, 380, 13, 64, 1.5, 6.5, 1.1, 8, 0, 'lžíce', 15, 'Vločky a müsli'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '0553884b-9898-4276-ad27-9269e0d77718' OR (name = 'Ovesné vločky' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'd5086b70-7411-4273-999f-60100961c00f', 'Sacharidy', 'Rýžové chlebíčky', 21, 387, 8.2, 79.5, 0.5, 2.8, 1.1, 3.1, 0, 'kus', 9, 'Pečivo'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'd5086b70-7411-4273-999f-60100961c00f' OR (name = 'Rýžové chlebíčky' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '9671d5d5-b699-48f8-aa39-c98daaeaf8a4', 'Sacharidy', 'Müsli - bez přidaného cukru', 22, 390, 8.6, 46, 4.6, 13, 2.4, 19, 0.13, 'lžíce', 15, 'Vločky a müsli'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '9671d5d5-b699-48f8-aa39-c98daaeaf8a4' OR (name = 'Müsli - bez přidaného cukru' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '5e25e27b-43e7-42d8-88d7-1b4ebb0bd5f6', 'Sacharidy', 'Fazole', 23, 340, 22, 58, 3, 1.55, 0.5, 16, 0, 'lžíce (syrové)', 20, 'Luštěniny'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '5e25e27b-43e7-42d8-88d7-1b4ebb0bd5f6' OR (name = 'Fazole' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '0d3eead6-f77f-4b5b-9bf9-bfb0c726e5cd', 'Sacharidy', 'Čočka hnědá', 24, 349, 24, 54, 3, 1.4, 0.1, 3.9, 0, 'lžíce (syrové)', 20, 'Luštěniny'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '0d3eead6-f77f-4b5b-9bf9-bfb0c726e5cd' OR (name = 'Čočka hnědá' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '6d3ec8a2-3b51-4259-a81d-e49728f576ed', 'Sacharidy', 'Čočka červená', 25, 351, 24, 57, 2.2, 1.7, 0.25, 12, 0, 'lžíce (syrové)', 20, 'Luštěniny'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '6d3ec8a2-3b51-4259-a81d-e49728f576ed' OR (name = 'Čočka červená' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '1a5e8681-880b-4431-910d-ad1bf5c511fd', 'Sacharidy', 'Cizrna', 26, 358, 20, 50, 1, 4.55, 0, 12, 0, 'lžíce (syrové)', 20, 'Luštěniny'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '1a5e8681-880b-4431-910d-ad1bf5c511fd' OR (name = 'Cizrna' AND macro = 'Sacharidy'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '6c9fc918-1ba7-4510-821d-9363c112ff16', 'Tuky', 'Máslo', 0, 745, 0.7, 1, 1, 82, 54, 0, 0.2, 'lžíce', 13, 'Oleje a máslo'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '6c9fc918-1ba7-4510-821d-9363c112ff16' OR (name = 'Máslo' AND macro = 'Tuky'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'fad752a3-f440-4aa3-a340-4a10cdcc67f5', 'Tuky', 'Olivový / řepkový / slunečnicový olej', 1, 898, 0, 0, 0, 99.7, 7.47, 0, 0, 'lžíce', 13, 'Oleje a máslo'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'fad752a3-f440-4aa3-a340-4a10cdcc67f5' OR (name = 'Olivový / řepkový / slunečnicový olej' AND macro = 'Tuky'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'f38ecae1-5b8d-41ab-8e1f-445813ad14e8', 'Tuky', 'Pesto bazalkové', 2, 461, 4.5, 8.7, 4.3, 45, 6, 0, 3.2, 'lžíce', 15, 'Ostatní'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'f38ecae1-5b8d-41ab-8e1f-445813ad14e8' OR (name = 'Pesto bazalkové' AND macro = 'Tuky'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'abb057f5-f6c7-48b1-bce4-ccf66b4a0cd4', 'Tuky', 'Pesto červené', 3, 307, 1.7, 10.7, 7, 27, 3.6, 0, 4.4, 'lžíce', 15, 'Ostatní'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'abb057f5-f6c7-48b1-bce4-ccf66b4a0cd4' OR (name = 'Pesto červené' AND macro = 'Tuky'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'cc257af4-192a-4a4b-827e-366e1ca4fe8e', 'Tuky', 'Pomazánkové máslo', 4, 315, 3, 6.6, 3.7, 31, 20, 0, 0.6, 'lžíce', 20, 'Sýry a pomazánky'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'cc257af4-192a-4a4b-827e-366e1ca4fe8e' OR (name = 'Pomazánkové máslo' AND macro = 'Tuky'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'f01a88dd-48e5-4b05-a868-3507b05bd238', 'Tuky', 'Lučina / Žervé', 5, 280, 7.9, 2.5, 1.8, 26, 15, 0, 0, 'lžíce', 20, 'Sýry a pomazánky'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'f01a88dd-48e5-4b05-a868-3507b05bd238' OR (name = 'Lučina / Žervé' AND macro = 'Tuky'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'f847b59f-fc26-4db4-ab01-bfef6e6e1f5b', 'Tuky', 'Lučina linie', 6, 190, 7.3, 4, 3, 16, 11, 0, 0.63, 'lžíce', 20, 'Sýry a pomazánky'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'f847b59f-fc26-4db4-ab01-bfef6e6e1f5b' OR (name = 'Lučina linie' AND macro = 'Tuky'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'c7c3bbcc-a005-4336-8b01-caebae20270c', 'Tuky', 'Smetana na vaření 12%', 7, 136, 2.8, 4.2, 4.2, 12, 7, 0, 0.1, 'lžíce', 15, 'Ostatní'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'c7c3bbcc-a005-4336-8b01-caebae20270c' OR (name = 'Smetana na vaření 12%' AND macro = 'Tuky'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '28c3f994-592d-477c-aaf4-b66f1d664a44', 'Tuky', 'Ořechy a semínka', 8, 584.4, 17.9, 18.2, 3.6, 53.6, 8.4, 9.6, 0, 'hrst', 30, 'Ořechy a semínka'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '28c3f994-592d-477c-aaf4-b66f1d664a44' OR (name = 'Ořechy a semínka' AND macro = 'Tuky'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '60214c51-0da6-4d0a-8f95-4218e63206d8', 'Tuky', 'Feta / Balkánský sýr', 9, 283, 17, 3, 3, 18, 12, 0, 3.8, 'balení', 200, 'Sýry a pomazánky'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '60214c51-0da6-4d0a-8f95-4218e63206d8' OR (name = 'Feta / Balkánský sýr' AND macro = 'Tuky'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT '5e7e4b73-e239-413e-b43c-d0ba4c791e2b', 'Tuky', 'Ořechové máslo', 10, 600, 24, 17, 4.9, 50, 7.7, 6.8, 0, 'lžíce', 16, 'Ořechy a semínka'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = '5e7e4b73-e239-413e-b43c-d0ba4c791e2b' OR (name = 'Ořechové máslo' AND macro = 'Tuky'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'a0460101-372f-4e96-84e1-09d245d6d937', 'Tuky', 'Avokádo', 11, 159, 1.5, 8.5, 0.5, 16, 9, 6, 0, 'kus', 150, 'Ostatní'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'a0460101-372f-4e96-84e1-09d245d6d937' OR (name = 'Avokádo' AND macro = 'Tuky'));--> statement-breakpoint
INSERT INTO "nutrition_foods" (id, macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g, household_unit_label, household_unit_grams, food_group)
SELECT 'f89e378b-6a94-4536-ba5c-b3a9c1035861', 'Tuky', 'Chia semínka', 12, 495, 19, 20, 4, 31, 3.3, 30, 0, 'lžíce', 12, 'Ořechy a semínka'
WHERE NOT EXISTS (SELECT 1 FROM "nutrition_foods" WHERE id = 'f89e378b-6a94-4536-ba5c-b3a9c1035861' OR (name = 'Chia semínka' AND macro = 'Tuky'));--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '60931ba2-000f-40c6-af71-8ac2fd7de2aa', 'Bench press', 'Hrudník', 'Velká činka', 0
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '60931ba2-000f-40c6-af71-8ac2fd7de2aa' OR name = 'Bench press');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '2a47aead-61ca-40e9-af2a-adecb6aa1c93', 'Bicepsový zdvih s velkou činkou', 'Biceps', 'Velká činka', 0
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '2a47aead-61ca-40e9-af2a-adecb6aa1c93' OR name = 'Bicepsový zdvih s velkou činkou');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '78a94bc6-6aa0-4be0-9128-1b574b6e54c4', 'Crunch', 'Core / břicho', 'Vlastní váha', 0
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '78a94bc6-6aa0-4be0-9128-1b574b6e54c4' OR name = 'Crunch');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '383b67db-d6d4-4bc0-ad8b-35d5b5bbcfc6', 'Dřep s velkou činkou', 'Nohy', 'Velká činka', 0
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '383b67db-d6d4-4bc0-ad8b-35d5b5bbcfc6' OR name = 'Dřep s velkou činkou');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '5ea6afbc-4d12-45ab-94cb-901074f57157', 'Shyby nadhmatem', 'Záda', 'Vlastní váha', 0
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '5ea6afbc-4d12-45ab-94cb-901074f57157' OR name = 'Shyby nadhmatem');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '67eb2c42-63fe-4a89-9180-1df70422abc1', 'Tlak nad hlavu s velkou činkou', 'Ramena', 'Velká činka', 0
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '67eb2c42-63fe-4a89-9180-1df70422abc1' OR name = 'Tlak nad hlavu s velkou činkou');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '37b01b87-0d43-47bf-a44d-1efa5cf27914', 'Trh (snatch)', 'Celé tělo', 'Velká činka', 0
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '37b01b87-0d43-47bf-a44d-1efa5cf27914' OR name = 'Trh (snatch)');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '64095510-4073-4d43-a2b4-dd97f8252ee6', 'Tricepsové kliky na bradlech', 'Triceps', 'Vlastní váha', 0
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '64095510-4073-4d43-a2b4-dd97f8252ee6' OR name = 'Tricepsové kliky na bradlech');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'cb274508-81cc-43e5-85e9-3afbb74ddf3b', 'Výpony ve stoje', 'Lýtka', 'Stroj', 0
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'cb274508-81cc-43e5-85e9-3afbb74ddf3b' OR name = 'Výpony ve stoje');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'a7c2fad9-996b-4d04-8778-be20dde8bf72', 'Zápěstní zdvih s velkou činkou', 'Předloktí', 'Velká činka', 0
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'a7c2fad9-996b-4d04-8778-be20dde8bf72' OR name = 'Zápěstní zdvih s velkou činkou');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '269440f2-6f4a-4c97-b736-72505e38ca52', 'Bicepsový zdvih s EZ činkou', 'Biceps', 'Velká činka', 1
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '269440f2-6f4a-4c97-b736-72505e38ca52' OR name = 'Bicepsový zdvih s EZ činkou');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'de49c9f6-fb5d-4460-974b-f26d0dd3248e', 'Nadhoz (clean and jerk)', 'Celé tělo', 'Velká činka', 1
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'de49c9f6-fb5d-4460-974b-f26d0dd3248e' OR name = 'Nadhoz (clean and jerk)');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '599d4452-f1fc-480f-8ca6-faa2ec72befb', 'Přední dřep', 'Nohy', 'Velká činka', 1
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '599d4452-f1fc-480f-8ca6-faa2ec72befb' OR name = 'Přední dřep');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'cc011855-6478-47d7-846e-ed44e9f94f63', 'Shyby podhmatem', 'Záda', 'Vlastní váha', 1
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'cc011855-6478-47d7-846e-ed44e9f94f63' OR name = 'Shyby podhmatem');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'f94105b5-d9f3-4240-a643-01cbed914253', 'Šikmý bench press', 'Hrudník', 'Velká činka', 1
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'f94105b5-d9f3-4240-a643-01cbed914253' OR name = 'Šikmý bench press');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '8ffe1a7d-74c0-4e2c-9d4c-6707e65848e9', 'Stahování kladky na triceps (tyč)', 'Triceps', 'Kladka', 1
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '8ffe1a7d-74c0-4e2c-9d4c-6707e65848e9' OR name = 'Stahování kladky na triceps (tyč)');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '16870d30-d528-4260-8ba9-84932fc8d3fe', 'Tlak nad hlavu s jednoručkami', 'Ramena', 'Jednoručky', 1
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '16870d30-d528-4260-8ba9-84932fc8d3fe' OR name = 'Tlak nad hlavu s jednoručkami');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'ead91adc-d0d8-48b7-9f01-fe015a639ba7', 'Výpony v sedě', 'Lýtka', 'Stroj', 1
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'ead91adc-d0d8-48b7-9f01-fe015a639ba7' OR name = 'Výpony v sedě');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '6e25e0a5-860c-405a-96e1-9f0df2c9027c', 'Zápěstní zdvih s jednoručkami', 'Předloktí', 'Jednoručky', 1
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '6e25e0a5-860c-405a-96e1-9f0df2c9027c' OR name = 'Zápěstní zdvih s jednoručkami');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'a28d937c-b935-41e4-b34a-e1e69dcbc964', 'Zvedání nohou ve visu', 'Core / břicho', 'Vlastní váha', 1
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'a28d937c-b935-41e4-b34a-e1e69dcbc964' OR name = 'Zvedání nohou ve visu');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '08f7ea7d-f147-466d-9725-473731762179', 'Arnold tlak', 'Ramena', 'Jednoručky', 2
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '08f7ea7d-f147-466d-9725-473731762179' OR name = 'Arnold tlak');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '6d196351-53be-412e-a7a9-021e95305059', 'Bench press na negativní lavici', 'Hrudník', 'Velká činka', 2
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '6d196351-53be-412e-a7a9-021e95305059' OR name = 'Bench press na negativní lavici');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'd18bd8d5-a18d-4758-ae50-89a37d97c08a', 'Bicepsový zdvih s jednoručkami', 'Biceps', 'Jednoručky', 2
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'd18bd8d5-a18d-4758-ae50-89a37d97c08a' OR name = 'Bicepsový zdvih s jednoručkami');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '1a11c3d1-ff0b-4672-8e63-697d93ba1882', 'Clean (trh do podřepu)', 'Celé tělo', 'Velká činka', 2
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '1a11c3d1-ff0b-4672-8e63-697d93ba1882' OR name = 'Clean (trh do podřepu)');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '5cc0c0b9-878f-4351-9fd7-3936d9a6cf9a', 'Farmářská chůze', 'Předloktí', 'Jednoručky', 2
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '5cc0c0b9-878f-4351-9fd7-3936d9a6cf9a' OR name = 'Farmářská chůze');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '237532f1-d913-4c12-ae8b-44630317dfc9', 'Leg press', 'Nohy', 'Stroj', 2
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '237532f1-d913-4c12-ae8b-44630317dfc9' OR name = 'Leg press');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '459bca60-c4ae-4df1-94ad-e0c778ad2fde', 'Plank', 'Core / břicho', 'Vlastní váha', 2
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '459bca60-c4ae-4df1-94ad-e0c778ad2fde' OR name = 'Plank');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '839c841a-a3b8-4e31-a400-6234772a8f6e', 'Stahování horní kladky nadhmatem', 'Záda', 'Kladka', 2
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '839c841a-a3b8-4e31-a400-6234772a8f6e' OR name = 'Stahování horní kladky nadhmatem');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '820b732d-fd5d-4f02-b451-9da551f59144', 'Stahování kladky na triceps (lano)', 'Triceps', 'Kladka', 2
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '820b732d-fd5d-4f02-b451-9da551f59144' OR name = 'Stahování kladky na triceps (lano)');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '90bf2a74-e4b2-44b2-be91-85bcc8b69f1c', 'Výpony s jednoručkami', 'Lýtka', 'Jednoručky', 2
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '90bf2a74-e4b2-44b2-be91-85bcc8b69f1c' OR name = 'Výpony s jednoručkami');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '92b17b3f-f32f-4902-923a-3e040fb9338f', 'Boční plank', 'Core / břicho', 'Vlastní váha', 3
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '92b17b3f-f32f-4902-923a-3e040fb9338f' OR name = 'Boční plank');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '4569625f-8477-4714-bc07-483d5e9e6d56', 'Bulharský dřep', 'Nohy', 'Jednoručky', 3
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '4569625f-8477-4714-bc07-483d5e9e6d56' OR name = 'Bulharský dřep');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '210cf092-cc3b-44ba-879b-ab6b87546cda', 'Francouzský tlak s EZ činkou', 'Triceps', 'Velká činka', 3
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '210cf092-cc3b-44ba-879b-ab6b87546cda' OR name = 'Francouzský tlak s EZ činkou');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '869849fd-9b10-4227-b72a-b2b035218b83', 'Kettlebell swing', 'Celé tělo', 'Kettlebell', 3
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '869849fd-9b10-4227-b72a-b2b035218b83' OR name = 'Kettlebell swing');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '6b951c58-35b7-4485-a10e-91ad42330477', 'Stahování horní kladky podhmatem', 'Záda', 'Kladka', 3
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '6b951c58-35b7-4485-a10e-91ad42330477' OR name = 'Stahování horní kladky podhmatem');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '0a40292e-aeea-44b1-b4dc-a03b0888d4a9', 'Střídavý zdvih s jednoručkami', 'Biceps', 'Jednoručky', 3
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '0a40292e-aeea-44b1-b4dc-a03b0888d4a9' OR name = 'Střídavý zdvih s jednoručkami');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '2473691e-1886-4e77-a76e-a04bc4458b56', 'Tlaky s jednoručkami na rovné lavici', 'Hrudník', 'Jednoručky', 3
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '2473691e-1886-4e77-a76e-a04bc4458b56' OR name = 'Tlaky s jednoručkami na rovné lavici');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'f46e9f76-66e6-4274-9b82-96e9a4e5f122', 'Upažování s jednoručkami', 'Ramena', 'Jednoručky', 3
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'f46e9f76-66e6-4274-9b82-96e9a4e5f122' OR name = 'Upažování s jednoručkami');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '81b79a8e-77dc-4436-8dfd-c4bd11fa2555', 'Visení na hrazdě', 'Předloktí', 'Vlastní váha', 3
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '81b79a8e-77dc-4436-8dfd-c4bd11fa2555' OR name = 'Visení na hrazdě');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'ac384816-8de7-4f16-9247-b09a3faa2b1b', 'Výpony na leg press', 'Lýtka', 'Stroj', 3
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'ac384816-8de7-4f16-9247-b09a3faa2b1b' OR name = 'Výpony na leg press');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '147f438c-4f34-4cba-9888-6c70b21b046a', 'Bulharský dřep s velkou činkou', 'Nohy', 'Velká činka', 4
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '147f438c-4f34-4cba-9888-6c70b21b046a' OR name = 'Bulharský dřep s velkou činkou');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '736966a1-5287-4312-884e-3a31b0d0bc91', 'Francouzský tlak s jednoručkou', 'Triceps', 'Jednoručky', 4
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '736966a1-5287-4312-884e-3a31b0d0bc91' OR name = 'Francouzský tlak s jednoručkou');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '239cdf5b-98aa-408d-b0c3-a233a646bb48', 'Jednonohé výpony', 'Lýtka', 'Vlastní váha', 4
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '239cdf5b-98aa-408d-b0c3-a233a646bb48' OR name = 'Jednonohé výpony');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '87f9b934-515a-43c6-adff-a426ae9570ed', 'Kladivový zdvih (hammer curl)', 'Biceps', 'Jednoručky', 4
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '87f9b934-515a-43c6-adff-a426ae9570ed' OR name = 'Kladivový zdvih (hammer curl)');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'dd954d78-77bd-45da-9654-40f247b6e48c', 'Ohnuté veslování s velkou činkou', 'Záda', 'Velká činka', 4
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'dd954d78-77bd-45da-9654-40f247b6e48c' OR name = 'Ohnuté veslování s velkou činkou');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'af0da9e7-494b-491f-aa98-dfaefd418849', 'Předpažování s jednoručkami', 'Ramena', 'Jednoručky', 4
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'af0da9e7-494b-491f-aa98-dfaefd418849' OR name = 'Předpažování s jednoručkami');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '002b20e4-b825-42b2-8dc4-e66de4c38fe0', 'Ruský twist', 'Core / břicho', 'Jiné', 4
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '002b20e4-b825-42b2-8dc4-e66de4c38fe0' OR name = 'Ruský twist');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'befecd2b-02c0-4fc6-a14d-c97501874398', 'Tlaky s jednoručkami na šikmé lavici', 'Hrudník', 'Jednoručky', 4
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'befecd2b-02c0-4fc6-a14d-c97501874398' OR name = 'Tlaky s jednoručkami na šikmé lavici');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '3e2eda65-f198-4cee-beba-0ec16b2abb12', 'Turkish get-up', 'Celé tělo', 'Kettlebell', 4
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '3e2eda65-f198-4cee-beba-0ec16b2abb12' OR name = 'Turkish get-up');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'ccef2b0a-b5ab-4bf5-adfe-e7d0d4092dd0', 'Wrist roller', 'Předloktí', 'Jiné', 4
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'ccef2b0a-b5ab-4bf5-adfe-e7d0d4092dd0' OR name = 'Wrist roller');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '22f2fb64-8261-4151-96b5-5be9e541fd2e', 'Burpees', 'Celé tělo', 'Vlastní váha', 5
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '22f2fb64-8261-4151-96b5-5be9e541fd2e' OR name = 'Burpees');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '38328c88-ff38-4531-b193-7a28bab8e460', 'Cable crunch na kladce', 'Core / břicho', 'Kladka', 5
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '38328c88-ff38-4531-b193-7a28bab8e460' OR name = 'Cable crunch na kladce');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '7bd40ca9-1a5c-4a4e-9bcb-f6d111e81e5f', 'Jednoruční veslování s jednoručkou', 'Záda', 'Jednoručky', 5
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '7bd40ca9-1a5c-4a4e-9bcb-f6d111e81e5f' OR name = 'Jednoruční veslování s jednoručkou');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'f98857f3-bf47-4753-807d-35dbfb79cff9', 'Kickback s jednoručkou', 'Triceps', 'Jednoručky', 5
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'f98857f3-bf47-4753-807d-35dbfb79cff9' OR name = 'Kickback s jednoručkou');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '19aa86bc-6420-40b3-8dae-7573b44a6282', 'Oslí výpony (donkey calf raise)', 'Lýtka', 'Stroj', 5
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '19aa86bc-6420-40b3-8dae-7573b44a6282' OR name = 'Oslí výpony (donkey calf raise)');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '6462acba-d4d9-4adf-a05e-eea719bac15e', 'Peck deck (motýlek)', 'Hrudník', 'Stroj', 5
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '6462acba-d4d9-4adf-a05e-eea719bac15e' OR name = 'Peck deck (motýlek)');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'ce47e76a-0338-4120-85ac-5aa8d2a54246', 'Upažování na kladce', 'Ramena', 'Kladka', 5
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'ce47e76a-0338-4120-85ac-5aa8d2a54246' OR name = 'Upažování na kladce');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'e2f39a70-d4ed-4e43-b6b8-4b81c44f6077', 'Výpady s jednoručkami', 'Nohy', 'Jednoručky', 5
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'e2f39a70-d4ed-4e43-b6b8-4b81c44f6077' OR name = 'Výpady s jednoručkami');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'd8740984-7c83-455c-91cf-efb3943b8682', 'Zdvih na kladce', 'Biceps', 'Kladka', 5
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'd8740984-7c83-455c-91cf-efb3943b8682' OR name = 'Zdvih na kladce');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '385c009c-b741-4198-8242-f769691cf0ed', 'Chodící výpady', 'Nohy', 'Jednoručky', 6
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '385c009c-b741-4198-8242-f769691cf0ed' OR name = 'Chodící výpady');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '173b45f0-b3c1-48a9-b289-891d25a90635', 'Kliky', 'Hrudník', 'Vlastní váha', 6
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '173b45f0-b3c1-48a9-b289-891d25a90635' OR name = 'Kliky');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'f2b28bc2-dddb-41b6-85b5-d8d5c8559308', 'Koncentrovaný zdvih', 'Biceps', 'Jednoručky', 6
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'f2b28bc2-dddb-41b6-85b5-d8d5c8559308' OR name = 'Koncentrovaný zdvih');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'd85dbd40-4c62-4f8a-8541-cff00d9846e4', 'Roll-out s kolečkem', 'Core / břicho', 'Jiné', 6
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'd85dbd40-4c62-4f8a-8541-cff00d9846e4' OR name = 'Roll-out s kolečkem');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '1bd42b23-f2ca-4799-b34f-f83b28102716', 'T-bar veslování', 'Záda', 'Stroj', 6
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '1bd42b23-f2ca-4799-b34f-f83b28102716' OR name = 'T-bar veslování');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '8ba73fa0-6951-466f-8ac9-071fb071f1be', 'Thruster', 'Celé tělo', 'Velká činka', 6
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '8ba73fa0-6951-466f-8ac9-071fb071f1be' OR name = 'Thruster');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'a7d18ae7-9a04-4984-a3a6-27c6a4b58b39', 'Úzký bench press', 'Triceps', 'Velká činka', 6
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'a7d18ae7-9a04-4984-a3a6-27c6a4b58b39' OR name = 'Úzký bench press');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '94488610-500d-46a5-b403-051aa8c866bf', 'Vzpažování s velkou činkou (upright row)', 'Ramena', 'Velká činka', 6
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '94488610-500d-46a5-b403-051aa8c866bf' OR name = 'Vzpažování s velkou činkou (upright row)');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '51447063-bbaf-4840-b4e3-ccc832ec1899', 'Kliky na bradlech (dipy)', 'Hrudník', 'Vlastní váha', 7
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '51447063-bbaf-4840-b4e3-ccc832ec1899' OR name = 'Kliky na bradlech (dipy)');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '9b943670-6bd6-4037-98a3-446e94d98140', 'Medicinbalový hod', 'Celé tělo', 'Jiné', 7
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '9b943670-6bd6-4037-98a3-446e94d98140' OR name = 'Medicinbalový hod');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'cf7ab162-cb5a-4cde-a7b2-e9ef70deaff5', 'Rumunský mrtvý tah', 'Nohy', 'Velká činka', 7
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'cf7ab162-cb5a-4cde-a7b2-e9ef70deaff5' OR name = 'Rumunský mrtvý tah');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'f143ba99-0e5a-4551-b187-5fe7da764dd2', 'Tricepsový tlak nad hlavou na kladce', 'Triceps', 'Kladka', 7
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'f143ba99-0e5a-4551-b187-5fe7da764dd2' OR name = 'Tricepsový tlak nad hlavou na kladce');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '3e75a281-92e6-4d30-bf4e-1a3cd824d1d3', 'Veslování na kladce v sedě', 'Záda', 'Kladka', 7
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '3e75a281-92e6-4d30-bf4e-1a3cd824d1d3' OR name = 'Veslování na kladce v sedě');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '91dc1a37-c2fd-445a-ab3f-940d8fb52dd4', 'Zakloněné upažování (reverse fly)', 'Ramena', 'Jednoručky', 7
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '91dc1a37-c2fd-445a-ab3f-940d8fb52dd4' OR name = 'Zakloněné upažování (reverse fly)');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'a43ca544-dbca-4238-ae50-537324bbabc3', 'Zdvih na Scott lavici', 'Biceps', 'Velká činka', 7
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'a43ca544-dbca-4238-ae50-537324bbabc3' OR name = 'Zdvih na Scott lavici');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '1f260a5b-acd5-4ee2-95fa-2e58be060e58', 'Zvedání kolen na bradlech', 'Core / břicho', 'Vlastní váha', 7
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '1f260a5b-acd5-4ee2-95fa-2e58be060e58' OR name = 'Zvedání kolen na bradlech');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '38f27d83-f491-4319-ae74-ff51d5370755', 'Cable crossover', 'Hrudník', 'Kladka', 8
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '38f27d83-f491-4319-ae74-ff51d5370755' OR name = 'Cable crossover');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '0f054550-bea4-43e3-8a94-678abb274069', 'Dead bug', 'Core / břicho', 'Vlastní váha', 8
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '0f054550-bea4-43e3-8a94-678abb274069' OR name = 'Dead bug');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'd3e080b1-390b-42b6-9d03-819d82ecd39a', 'Kliky s úzkým postavením rukou', 'Triceps', 'Vlastní váha', 8
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'd3e080b1-390b-42b6-9d03-819d82ecd39a' OR name = 'Kliky s úzkým postavením rukou');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'fa035d21-83da-4eae-ba42-a41d344b005c', 'Mrtvý tah na propnuté nohy', 'Nohy', 'Velká činka', 8
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'fa035d21-83da-4eae-ba42-a41d344b005c' OR name = 'Mrtvý tah na propnuté nohy');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '842f5179-b49b-4986-9ca3-f09e311ff456', 'Tažení sáněk (sled push/pull)', 'Celé tělo', 'Jiné', 8
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '842f5179-b49b-4986-9ca3-f09e311ff456' OR name = 'Tažení sáněk (sled push/pull)');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '7b6af73b-85aa-4c90-9f09-1fc35f9207d6', 'Tlaky na ramena na stroji', 'Ramena', 'Stroj', 8
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '7b6af73b-85aa-4c90-9f09-1fc35f9207d6' OR name = 'Tlaky na ramena na stroji');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'd6349c7c-2fda-471b-a1cd-7980db05429b', 'Veslování na Hammer stroji', 'Záda', 'Stroj', 8
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'd6349c7c-2fda-471b-a1cd-7980db05429b' OR name = 'Veslování na Hammer stroji');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'd5d29fe7-5cba-4506-a658-e5d45b802661', 'Zdvih s gumou', 'Biceps', 'Guma', 8
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'd5d29fe7-5cba-4506-a658-e5d45b802661' OR name = 'Zdvih s gumou');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '7dd99ba3-e202-4cb6-ab28-fb957a2c4cf1', 'Battle ropes', 'Celé tělo', 'Jiné', 9
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '7dd99ba3-e202-4cb6-ab28-fb957a2c4cf1' OR name = 'Battle ropes');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '8a6a5491-cb3f-480a-94ae-cafbef80b71d', 'Face pull na zadní deltu', 'Ramena', 'Guma', 9
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '8a6a5491-cb3f-480a-94ae-cafbef80b71d' OR name = 'Face pull na zadní deltu');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '53a0d2a0-01c5-47e9-9bb0-f6afc7364fef', 'Hip thrust s velkou činkou', 'Nohy', 'Velká činka', 9
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '53a0d2a0-01c5-47e9-9bb0-f6afc7364fef' OR name = 'Hip thrust s velkou činkou');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '0635dd23-35bc-44a7-84a9-886eaa9bb568', 'Hollow hold', 'Core / břicho', 'Vlastní váha', 9
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '0635dd23-35bc-44a7-84a9-886eaa9bb568' OR name = 'Hollow hold');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'a744ca4c-fd31-4f94-9b14-d25f5914ab04', 'Mrtvý tah', 'Záda', 'Velká činka', 9
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'a744ca4c-fd31-4f94-9b14-d25f5914ab04' OR name = 'Mrtvý tah');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '21754e5e-f524-42b4-b691-bc5f5b638763', 'Tlaky na hrudník na stroji', 'Hrudník', 'Stroj', 9
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '21754e5e-f524-42b4-b691-bc5f5b638763' OR name = 'Tlaky na hrudník na stroji');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '9b06fa98-5b0e-4853-a794-e77b79279553', 'Box jump', 'Celé tělo', 'Vlastní váha', 10
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '9b06fa98-5b0e-4853-a794-e77b79279553' OR name = 'Box jump');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'c2cd8847-9420-41e5-bcde-c000d357d7fd', 'Hyperextenze', 'Záda', 'Vlastní váha', 10
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'c2cd8847-9420-41e5-bcde-c000d357d7fd' OR name = 'Hyperextenze');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '70764bb4-16ce-439f-b8a0-bc3a12b34c3f', 'Leg extension', 'Nohy', 'Stroj', 10
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '70764bb4-16ce-439f-b8a0-bc3a12b34c3f' OR name = 'Leg extension');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '5cdb8f4c-f9cb-490b-a202-84a4f4714312', 'Rozpažování s jednoručkami', 'Hrudník', 'Jednoručky', 10
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '5cdb8f4c-f9cb-490b-a202-84a4f4714312' OR name = 'Rozpažování s jednoručkami');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '47782276-01f4-4a54-a489-e01965bafda1', 'Shrugy s velkou činkou', 'Ramena', 'Velká činka', 10
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '47782276-01f4-4a54-a489-e01965bafda1' OR name = 'Shrugy s velkou činkou');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '486cc8a6-5708-4c3f-9e67-b2cbaf08c9af', 'Sklapovačka (V-up)', 'Core / břicho', 'Vlastní váha', 10
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '486cc8a6-5708-4c3f-9e67-b2cbaf08c9af' OR name = 'Sklapovačka (V-up)');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '540f7a11-799b-4beb-8bf6-f8f2f37ebefe', 'Face pull', 'Záda', 'Guma', 11
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '540f7a11-799b-4beb-8bf6-f8f2f37ebefe' OR name = 'Face pull');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '396b67fb-63b1-4495-a57d-7a5671cc892c', 'Leg curl vleže', 'Nohy', 'Stroj', 11
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '396b67fb-63b1-4495-a57d-7a5671cc892c' OR name = 'Leg curl vleže');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'c3391e6d-e54f-4a6b-a0ef-f78ae385c46b', 'Shrugy s jednoručkami', 'Ramena', 'Jednoručky', 11
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'c3391e6d-e54f-4a6b-a0ef-f78ae385c46b' OR name = 'Shrugy s jednoručkami');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '4d01038f-2936-4c43-a25b-c22767cbc5fc', 'Tlaky v lehu v Smith stroji', 'Hrudník', 'Stroj', 11
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '4d01038f-2936-4c43-a25b-c22767cbc5fc' OR name = 'Tlaky v lehu v Smith stroji');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '7ebd00cd-fa02-420a-b17f-918f6247bbcd', 'Wall ball', 'Celé tělo', 'Jiné', 11
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '7ebd00cd-fa02-420a-b17f-918f6247bbcd' OR name = 'Wall ball');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '72737d86-0b2a-4126-8555-ebec532c0445', 'Leg curl vsedě', 'Nohy', 'Stroj', 12
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '72737d86-0b2a-4126-8555-ebec532c0445' OR name = 'Leg curl vsedě');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'c7fd6af4-0faf-41bc-84d1-72271d3c06fe', 'Mountain climbers', 'Celé tělo', 'Vlastní váha', 12
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'c7fd6af4-0faf-41bc-84d1-72271d3c06fe' OR name = 'Mountain climbers');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '1f2a5fe0-a2c4-4506-97ec-1e708ebc55a3', 'Pullover s jednoručkou', 'Záda', 'Jednoručky', 12
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '1f2a5fe0-a2c4-4506-97ec-1e708ebc55a3' OR name = 'Pullover s jednoručkou');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '82a0a935-e161-4437-8e06-897c38a887c6', 'Deadlift high pull', 'Celé tělo', 'Velká činka', 13
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '82a0a935-e161-4437-8e06-897c38a887c6' OR name = 'Deadlift high pull');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '8594ffa1-28cb-4e4f-a420-8062604b8289', 'Goblet dřep', 'Nohy', 'Kettlebell', 13
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '8594ffa1-28cb-4e4f-a420-8062604b8289' OR name = 'Goblet dřep');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'f62e4d9b-2ff8-43f2-995b-994f3429099b', 'Stahování jednoruč na kladce', 'Záda', 'Kladka', 13
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'f62e4d9b-2ff8-43f2-995b-994f3429099b' OR name = 'Stahování jednoruč na kladce');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'ebc611ed-4491-4584-a0ca-de817142f6d8', 'Austrálské shyby (row)', 'Záda', 'Vlastní váha', 14
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'ebc611ed-4491-4584-a0ca-de817142f6d8' OR name = 'Austrálské shyby (row)');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'd227f747-bdcd-4431-ab2b-481d04060a26', 'Sumo dřep s činkou', 'Nohy', 'Velká činka', 14
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'd227f747-bdcd-4431-ab2b-481d04060a26' OR name = 'Sumo dřep s činkou');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '9dc58db2-a170-414e-9211-515899b29a19', 'Výstupy na bedýnku', 'Nohy', 'Jednoručky', 15
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '9dc58db2-a170-414e-9211-515899b29a19' OR name = 'Výstupy na bedýnku');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'b6ac98e0-90ac-4849-9bad-f97523050151', 'Hack dřep', 'Nohy', 'Stroj', 16
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'b6ac98e0-90ac-4849-9bad-f97523050151' OR name = 'Hack dřep');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '4312b91b-80d5-47e2-9658-5e45504f48eb', 'Dřep v Smith stroji', 'Nohy', 'Stroj', 17
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '4312b91b-80d5-47e2-9658-5e45504f48eb' OR name = 'Dřep v Smith stroji');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '0c4b42ab-30a6-49d0-9970-7ec98e827f93', 'Nordic hamstring curl', 'Nohy', 'Vlastní váha', 18
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '0c4b42ab-30a6-49d0-9970-7ec98e827f93' OR name = 'Nordic hamstring curl');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '531803a9-c7de-4fe9-834a-eca7ed0d6886', 'Addukce na stroji', 'Nohy', 'Stroj', 19
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '531803a9-c7de-4fe9-834a-eca7ed0d6886' OR name = 'Addukce na stroji');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '60c1eb38-3067-4822-bddc-078d2e250478', 'Abdukce na stroji', 'Nohy', 'Stroj', 20
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '60c1eb38-3067-4822-bddc-078d2e250478' OR name = 'Abdukce na stroji');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '44214e45-e415-4fdd-9b9e-bf9a3f503d5d', 'Dřep s kettlebell', 'Nohy', 'Kettlebell', 21
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '44214e45-e415-4fdd-9b9e-bf9a3f503d5d' OR name = 'Dřep s kettlebell');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'd568135b-3ea4-412f-84e5-b7ec95af3cff', 'Jednonohý dřep na bedýnku', 'Nohy', 'Vlastní váha', 22
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'd568135b-3ea4-412f-84e5-b7ec95af3cff' OR name = 'Jednonohý dřep na bedýnku');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT '9920f20e-1a51-4574-b8ef-6b73f4c44e6b', 'Step-up s jednoručkami', 'Nohy', 'Jednoručky', 23
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = '9920f20e-1a51-4574-b8ef-6b73f4c44e6b' OR name = 'Step-up s jednoručkami');--> statement-breakpoint
INSERT INTO "exercise_library" (id, name, muscle_group, equipment, sort_order)
SELECT 'da2a9863-dfa5-4a57-9df8-77413cc6ff7b', 'Sumo mrtvý tah s kettlebell', 'Nohy', 'Kettlebell', 24
WHERE NOT EXISTS (SELECT 1 FROM "exercise_library" WHERE id = 'da2a9863-dfa5-4a57-9df8-77413cc6ff7b' OR name = 'Sumo mrtvý tah s kettlebell');--> statement-breakpoint
UPDATE "service_types"
SET slug = 'trenink-plan', description = 'Plán na doma nebo do posilovny se specifickým cílem a zaměřením. Vstupní konzultace v ceně.'
WHERE slug = 'treninkovy-plan' AND NOT EXISTS (SELECT 1 FROM "service_types" WHERE slug = 'trenink-plan');--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Skyr 0%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'skyr'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Ovesné vločky' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'ovesné vločky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Ořechy a semínka' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'ořechy nebo semínka'))
WHERE client_id IS NULL AND title = 'Skyr s ovesnými vločkami a ořechy'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Odtučněný tvaroh' LIMIT 1), 'slot', 'Bílkoviny', 'share', 0.6667, 'label', 'odtučněný tvaroh'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Řecký jogurt' LIMIT 1), 'slot', 'Bílkoviny', 'share', 0.3333, 'label', 'řecký jogurt'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name LIKE 'Klasické a tropické ovoce%' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'ovoce (jablko, kiwi, mango, borůvky)'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Ořechové máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'ořechové máslo'))
WHERE client_id IS NULL AND title = 'Tvarohová miska s ovocem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Vejce' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'vejce'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Celozrnné pečivo' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnné pečivo'))
WHERE client_id IS NULL AND title = 'Míchaná vajíčka s pečivem a rajčaty'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuřecí šunka >90%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'kuřecí šunka'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Rýžové chlebíčky' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'rýžové chlebíčky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Lučina / Žervé' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'lučina'))
WHERE client_id IS NULL AND title = 'Rýžové chlebíčky se šunkou a lučinou'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Vaječné bílky' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'vaječné bílky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Celozrnný toustový chléb' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnný toustový chléb'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olivový olej'))
WHERE client_id IS NULL AND title = 'Bílková omeleta se špenátem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Řecký jogurt' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'řecký jogurt'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name LIKE 'Bobule, citrusy a peckovice%' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'bobule nebo citrusy (jahody, maliny, pomeranč)'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Ořechy a semínka' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'ořechy nebo semínka'))
WHERE client_id IS NULL AND title = 'Řecký jogurt s ovocem a semínky'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Cottage' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'cottage'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Knäckebrot' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'knäckebrot'))
WHERE client_id IS NULL AND title = 'Cottage na knäckebrotu'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tvarůžky' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'olomoucké tvarůžky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Žitný chléb' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'žitný chléb'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'máslo'))
WHERE client_id IS NULL AND title = 'Tvarůžky na žitném chlebu'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Skyr 0%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'skyr'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name LIKE 'Sladké a exotické ovoce%' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'banán nebo jiné sladké ovoce'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Ořechové máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'ořechové máslo'))
WHERE client_id IS NULL AND title = 'Skyr s banánem a ořechovým máslem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuřecí prsa' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'kuřecí prsa'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Rýže' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'rýže'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olivový olej'))
WHERE client_id IS NULL AND title = 'Kuřecí prsa s rýží a zeleninou'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Losos' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'losos'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Batáty' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'batáty'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olivový olej'))
WHERE client_id IS NULL AND title = 'Losos s pečenými batáty'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tuňák ve vlastní šťávě' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'tuňák ve vlastní šťávě'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Těstoviny' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'těstoviny'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Pesto bazalkové' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'bazalkové pesto'))
WHERE client_id IS NULL AND title = 'Těstoviny s tuňákem a pestem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Hovězí kýta' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'hovězí kýta'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Brambory' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'brambory'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 0.5, 'label', 'olivový olej'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Máslo' LIMIT 1), 'slot', 'Tuky', 'share', 0.5, 'label', 'máslo'))
WHERE client_id IS NULL AND title = 'Dušené hovězí na cibulce s bramborem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tofu' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'tofu'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuskus' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'kuskus'))
WHERE client_id IS NULL AND title = 'Tofu s kuskusem a zeleninou'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Krůtí prsa' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'krůtí prsa'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Quinoa' LIMIT 1), 'slot', 'Sacharidy', 'share', 0.6667, 'label', 'quinoa'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Cizrna' LIMIT 1), 'slot', 'Sacharidy', 'share', 0.3333, 'label', 'cizrna'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Feta / Balkánský sýr' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'feta'))
WHERE client_id IS NULL AND title = 'Krůtí salát s quinoou, cizrnou a fetou'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Treska' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'treska'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Brambory' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'brambory'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'máslo'))
WHERE client_id IS NULL AND title = 'Treska s bramborovou kaší'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tuňák ve vlastní šťávě' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'tuňák ve vlastní šťávě'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Fazole' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'fazole'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olivový olej'))
WHERE client_id IS NULL AND title = 'Salát s tuňákem a fazolemi'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Odtučněný tvaroh' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'odtučněný tvaroh'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Celozrnné pečivo' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnné pečivo'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Lučina linie' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'lučina'))
WHERE client_id IS NULL AND title = 'Tvarohová pomazánka s pečivem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kefírové mléko' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'kefírové mléko'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name LIKE 'Klasické a tropické ovoce%' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'ovoce (banán, mango, borůvky)'))
WHERE client_id IS NULL AND title = 'Kefírové smoothie s ovocem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Řecký jogurt 5%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'řecký jogurt'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name LIKE 'Bobule, citrusy a peckovice%' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'maliny, jahody nebo borůvky'))
WHERE client_id IS NULL AND title = 'Hustý jogurt s malinami'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Vaječné bílky' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'vaječné bílky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tortilla celozrnná' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnná tortilla'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Avokádo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'avokádo'))
WHERE client_id IS NULL AND title = 'Snídaňová tortilla s bílky a avokádem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Cottage light' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'cottage light'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Celozrnný toustový chléb' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnný toustový chléb'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Avokádo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'avokádo'))
WHERE client_id IS NULL AND title = 'Toast s cottage a avokádem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Vepřová šunka >90%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'šunka'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Žitný chléb' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'žitný chléb'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'máslo'))
WHERE client_id IS NULL AND title = 'Žitný chléb se šunkou a máslem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Vaječné bílky' LIMIT 1), 'slot', 'Bílkoviny', 'share', 0.6667, 'label', 'vaječné bílky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Odtučněný tvaroh' LIMIT 1), 'slot', 'Bílkoviny', 'share', 0.3333, 'label', 'odtučněný tvaroh'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Ovesné vločky' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'ovesné vločky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olej na smažení'))
WHERE client_id IS NULL AND title = 'Ovesné lívance s tvarohem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Skyr 0%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'skyr'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name LIKE 'Klasické a tropické ovoce%' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'ovoce (mango, kiwi, jablko)'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Chia semínka' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'chia semínka'))
WHERE client_id IS NULL AND title = 'Chia pudink se skyrem a ovocem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Eidam 20%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'eidam 20 %'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kukuřičné chlebíčky' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'kukuřičné chlebíčky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Pomazánkové máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'pomazánkové máslo'))
WHERE client_id IS NULL AND title = 'Kukuřičné chlebíčky s eidamem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Polotučný tvaroh 4%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'polotučný tvaroh'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Ovesné vločky' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'ovesné vločky'))
WHERE client_id IS NULL AND title = 'Tvaroh s ovesnými vločkami a skořicí'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Mozzarella Light' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'mozzarella light'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Celozrnné pečivo' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnné pečivo'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Pesto bazalkové' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'bazalkové pesto'))
WHERE client_id IS NULL AND title = 'Caprese s mozzarellou a pečivem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Cottage light' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'cottage light'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Knäckebrot' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'knäckebrot'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Lučina / Žervé' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'lučina'))
WHERE client_id IS NULL AND title = 'Cottage dip se zeleninou a knäckebrotem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tuňák ve vlastní šťávě' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'tuňák ve vlastní šťávě'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Rýžové chlebíčky' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'rýžové chlebíčky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Lučina / Žervé' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'lučina'))
WHERE client_id IS NULL AND title = 'Tuňáková pomazánka na rýžových chlebíčkách'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Řecký jogurt' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'řecký jogurt'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name LIKE 'Sladké a exotické ovoce%' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'banán'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Ořechové máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'ořechové máslo'))
WHERE client_id IS NULL AND title = 'Banánové smoothie s jogurtem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuřecí šunka >90%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'kuřecí šunka'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tortilla celozrnná' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnná tortilla'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Pomazánkové máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'pomazánkové máslo'))
WHERE client_id IS NULL AND title = 'Šunková tortilla s okurkou'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Řecký jogurt' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'řecký jogurt'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Cizrna' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'cizrna'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olivový olej'))
WHERE client_id IS NULL AND title = 'Domácí hummus s jogurtem a zeleninou'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuřecí stehenní řízek' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'kuřecí stehenní řízky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Brambory' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'brambory'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olivový olej'))
WHERE client_id IS NULL AND title = 'Kuřecí stehna s bramborami z trouby'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Vepřová panenka' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'vepřová panenka'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Bulgur' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'bulgur'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olivový olej'))
WHERE client_id IS NULL AND title = 'Vepřová panenka s bulgurem a zeleninou'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Pstruh' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'pstruh'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Brambory' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'brambory'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'máslo'))
WHERE client_id IS NULL AND title = 'Pstruh na másle s bramborem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Candát' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'candát'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Rýže' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'rýže'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'máslo'))
WHERE client_id IS NULL AND title = 'Candát na másle s rýží'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Králičí maso' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'králičí maso'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Těstoviny' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'těstoviny'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Smetana na vaření 12%' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'smetana na vaření'))
WHERE client_id IS NULL AND title = 'Králík na smetaně s těstovinami'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Hovězí zadní' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'hovězí zadní'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Těstoviny rýžové' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'rýžové nudle'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olej'))
WHERE client_id IS NULL AND title = 'Hovězí s rýžovými nudlemi a zeleninou'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Krůtí prsa' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'krůtí prsa'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Rýže' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'rýže'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Smetana na vaření 12%' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'smetana na vaření'))
WHERE client_id IS NULL AND title = 'Krůtí kari s rýží'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tuňák ve vlastní šťávě' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'tuňák ve vlastní šťávě'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Čočka červená' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'červená čočka'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olivový olej'))
WHERE client_id IS NULL AND title = 'Teplý čočkový salát s tuňákem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tempeh' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'tempeh'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Quinoa' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'quinoa'))
WHERE client_id IS NULL AND title = 'Tempeh s quinoou a zeleninou'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Losos' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'losos'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuskus' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'kuskus'))
WHERE client_id IS NULL AND title = 'Losos s kuskusem a pečenou zeleninou'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuřecí prsa' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'kuřecí prsa'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Gnocci' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'gnocchi'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Pesto bazalkové' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'bazalkové pesto'))
WHERE client_id IS NULL AND title = 'Gnocchi s kuřetem a pestem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuřecí prsa' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'kuřecí prsa'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tortilla celozrnná' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnná tortilla'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Avokádo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'avokádo'))
WHERE client_id IS NULL AND title = 'Kuřecí wrap s avokádem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Hovězí zadní' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'mleté hovězí'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Fazole' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'fazole'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olej'))
WHERE client_id IS NULL AND title = 'Chilli con carne'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuřecí prsa' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'kuřecí prsa'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Rýže' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'rýže'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'máslo'))
WHERE client_id IS NULL AND title = 'Kuřecí rizoto se zeleninou'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tofu' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'tofu'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Rýže' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'rýže'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Smetana na vaření 12%' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'smetana na vaření'))
WHERE client_id IS NULL AND title = 'Zeleninové kari s tofu'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Treska' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'treska'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tortilla celozrnná' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnné tortilly'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Avokádo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'avokádo'))
WHERE client_id IS NULL AND title = 'Rybí tacos s avokádem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Vejce' LIMIT 1), 'slot', 'Bílkoviny', 'share', 0.6667, 'label', 'vejce'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Parmezán / Grana Padano' LIMIT 1), 'slot', 'Bílkoviny', 'share', 0.3333, 'label', 'parmazán'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Celozrnné pečivo' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnné pečivo'))
WHERE client_id IS NULL AND title = 'Zeleninová omeleta s parmazánem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Cottage light' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'cottage light'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Celozrnné pečivo' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnné pečivo'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Feta / Balkánský sýr' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'feta'))
WHERE client_id IS NULL AND title = 'Řecký salát s cottage a fetou'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Cottage' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'cottage'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Brambory' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'brambory'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'máslo'))
WHERE client_id IS NULL AND title = 'Zapečené brambory s cottage'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);--> statement-breakpoint
UPDATE "nutrition_recipe_library"
SET ingredients = jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tuňák ve vlastní šťávě' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'tuňák ve vlastní šťávě'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Batáty' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'batáty'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Lučina linie' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'lučina'))
WHERE client_id IS NULL AND title = 'Pečený batát plněný tuňákem'
  AND EXISTS (SELECT 1 FROM jsonb_array_elements(ingredients) e WHERE e->>'foodId' IS NULL);
