-- Carb-source ingredient catalogue, from the trainer's own researched macro
-- reference table. The three fruit rows are category averages (not single
-- foods) — their parenthetical lists which specific fruits (from a
-- separate "Ovoce + ořechy" working sheet) that average is blended from,
-- corrected to match that sheet's actual grouping (the source CSV's own
-- parenthetical text had Granátové jablko/Třešně swapped between groups 2
-- and 3). Brand/package-size columns dropped, same as nutrition_foods.sql.
INSERT INTO nutrition_foods
  (macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g)
VALUES
  ('Sacharidy', 'Bobule, citrusy a peckovice (Meloun vodní, Jahody, Citron, Broskev, Ostružiny, Nektarinka, Grep, Papája, Meruňky, Švestky, Pomeranč, Maliny)', 0, 41, 0.9, 10.2, 6.9, 0.3, 0.0, 2.4, NULL),
  ('Sacharidy', 'Mléko 1,5%', 1, 45, 3.2, 4.7, 4.7, 1.5, 0.9, 0, 0.12),
  ('Sacharidy', 'Klasické a tropické ovoce (Ananas, Mandarinka, Jablko, Borůvky, Kiwi, Granátové jablko, Mango, Hruška)', 2, 61, 0.7, 14.4, 10.8, 0.3, 0.0, 2.5, NULL),
  ('Sacharidy', 'Brambory', 3, 79, 2, 17, 1.3, 0.2, 0, 1.7, 0),
  ('Sacharidy', 'Sladké a exotické ovoce (Fíky, Třešně, Hroznové víno, Banán, Marakuja)', 4, 81, 1.2, 18.9, 14.0, 0.4, 0.0, 4.0, NULL),
  ('Sacharidy', 'Batáty', 5, 81, 1.5, 18, 5.5, 0.2, 0, 2.9, 0),
  ('Sacharidy', 'Gnocci', 6, 152, 4.2, 32, 0.2, 0.5, 0.2, 0, 0.97),
  ('Sacharidy', 'Žitný chléb', 7, 240, 7, 44, 2, 2, 1, 5, 1.2),
  ('Sacharidy', 'Celozrnné pečivo', 8, 255, 10, 53, 5, 2, 1, 6, 1.2),
  ('Sacharidy', 'Celozrnný toustový chléb', 9, 260, 9, 45, 3, 4, 0.4, 6, 1),
  ('Sacharidy', 'Tortilla celozrnná', 10, 289, 9.3, 46.8, 3, 6, 1, 2.8, 1),
  ('Sacharidy', 'Knäckebrot', 11, 336, 9.5, 50, 2, 2, 0.4, 19, 1),
  ('Sacharidy', 'Těstoviny kukuřičné', 12, 345, 6, 79, 1, 0.8, 0, 2.5, 0),
  ('Sacharidy', 'Rýže', 13, 346, 7.1, 79, 0, 0.2, 0, 1.5, 0),
  ('Sacharidy', 'Kukuřičné chlebíčky', 14, 351, 9, 76.5, 0.6, 2.9, 1.3, 5.1, 0),
  ('Sacharidy', 'Kuskus', 15, 354, 13, 68, 3, 2, 0.2, 7, 0),
  ('Sacharidy', 'Těstoviny rýžové', 16, 354, 4.5, 83, 2.2, 0.5, 0.2, 0.6, 0),
  ('Sacharidy', 'Bulgur', 17, 356, 11.5, 71, 0.4, 1.7, 0.2, 10, 0),
  ('Sacharidy', 'Těstoviny', 18, 365, 12, 72, 3, 1.5, 0.4, 3, 0),
  ('Sacharidy', 'Quinoa', 19, 368, 14, 64, 3, 6, 0.45, 7.5, 0),
  ('Sacharidy', 'Ovesné vločky', 20, 380, 13, 64, 1.5, 6.5, 1.1, 8, 0),
  ('Sacharidy', 'Rýžové chlebíčky', 21, 387, 8.2, 79.5, 0.5, 2.8, 1.1, 3.1, 0),
  ('Sacharidy', 'Müsli - bez přidaného cukru', 22, 390, 8.6, 46, 4.6, 13, 2.4, 19, 0.13),
  ('Sacharidy', 'Fazole', 23, 340, 22, 58, 3, 1.55, 0.5, 16, 0),
  ('Sacharidy', 'Čočka hnědá', 24, 349, 24, 54, 3, 1.4, 0.1, 3.9, 0),
  ('Sacharidy', 'Čočka červená', 25, 351, 24, 57, 2.2, 1.7, 0.25, 12, 0),
  ('Sacharidy', 'Cizrna', 26, 358, 20, 50, 1, 4.55, 0, 12, 0);
