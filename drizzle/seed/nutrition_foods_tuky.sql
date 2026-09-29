-- Fat-source ingredient catalogue, from the trainer's own researched macro
-- reference table. "Ořechy a semínka" is a single blended average across
-- all 15 nuts/seeds from the separate "Ovoce + ořechy" working sheet (not
-- split into tree-nuts vs. seeds sub-averages — that's how it's given in
-- the source). Brand/package-size columns dropped, same as
-- nutrition_foods.sql.
INSERT INTO nutrition_foods
  (macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g)
VALUES
  ('Tuky', 'Máslo', 0, 745, 0.7, 1, 1, 82, 54, 0, 0.2),
  ('Tuky', 'Olivový / řepkový / slunečnicový olej', 1, 898, 0, 0, 0, 99.7, 7.47, 0, 0),
  ('Tuky', 'Pesto bazalkové', 2, 461, 4.5, 8.7, 4.3, 45, 6, 0, 3.2),
  ('Tuky', 'Pesto červené', 3, 307, 1.7, 10.7, 7, 27, 3.6, 0, 4.4),
  ('Tuky', 'Pomazánkové máslo', 4, 315, 3, 6.6, 3.7, 31, 20, 0, 0.6),
  ('Tuky', 'Lučina / Žervé', 5, 280, 7.9, 2.5, 1.8, 26, 15, 0, 0),
  ('Tuky', 'Lučina linie', 6, 190, 7.3, 4, 3, 16, 11, 0, 0.63),
  ('Tuky', 'Smetana na vaření 12%', 7, 136, 2.8, 4.2, 4.2, 12, 7, 0, 0.1),
  ('Tuky', 'Ořechy a semínka', 8, 584.4, 17.9, 18.2, 3.6, 53.6, 8.4, 9.6, 0),
  ('Tuky', 'Feta / Balkánský sýr', 9, 283, 17, 3, 3, 18, 12, 0, 3.8),
  ('Tuky', 'Ořechové máslo', 10, 600, 24, 17, 4.9, 50, 7.7, 6.8, 0),
  ('Tuky', 'Avokádo', 11, 159, 1.5, 8.5, 0.5, 16, 9, 6, 0),
  ('Tuky', 'Chia semínka', 12, 495, 19, 20, 4, 31, 3.3, 30, 0);
