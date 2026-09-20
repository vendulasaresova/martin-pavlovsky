-- Protein-source ingredient catalogue, from the trainer's own researched
-- macro reference table (branded package sizes / manufacturer names
-- dropped — nutrition_foods only tracks per-100g values, not those). One
-- duplicate row in the source (Tuňák ve vlastní šťávě, listed twice under
-- two package sizes with identical per-100g values) was merged into one.

-- The single pre-existing "Kuřecí prsa" row (empty test data from earlier
-- in the session) gets its real values instead of a duplicate insert.
UPDATE nutrition_foods
SET
  energy_kcal_per_100g = 106,
  protein_g_per_100g = 23,
  carb_g_per_100g = 0,
  sugars_g_per_100g = 0,
  fat_g_per_100g = 1.5,
  saturated_fat_g_per_100g = 0.3,
  fiber_g_per_100g = 0,
  salt_g_per_100g = 0.05
WHERE name = 'Kuřecí prsa';

INSERT INTO nutrition_foods
  (macro, name, sort_order, energy_kcal_per_100g, protein_g_per_100g, carb_g_per_100g, sugars_g_per_100g, fat_g_per_100g, saturated_fat_g_per_100g, fiber_g_per_100g, salt_g_per_100g)
VALUES
  ('Bílkoviny', 'Tuňák ve vlastní šťávě', 0, 118, 26.5, 0.25, 0.25, 1.25, 0.6, 0, 0.9),
  ('Bílkoviny', 'Vaječné bílky', 1, 50, 10.2, 1.1, 1.1, 0.5, 0.5, 0, 0.4),
  ('Bílkoviny', 'Tvarůžky', 2, 127, 29, 1.2, 0.4, 0.5, 0.3, 0, 4),
  ('Bílkoviny', 'Odtučněný tvaroh', 3, 67, 11.7, 4, 4, 0.3, 0.15, 0, 0.1),
  ('Bílkoviny', 'Skyr 0%', 4, 64, 12, 3.5, 3.5, 0.2, 0.2, 0, 0.09),
  ('Bílkoviny', 'Kuřecí šunka >90%', 5, 88, 19.3, 0.5, 0.4, 1.3, 0.4, 0, 2),
  ('Bílkoviny', 'Řecký jogurt', 6, 57, 10, 3.5, 2.7, 0.3, 0.2, 0, 0.1),
  ('Bílkoviny', 'Vepřová šunka >90%', 7, 110, 18.9, 0.8, 0.1, 3.2, 0.8, 0, 1.5),
  ('Bílkoviny', 'Cottage light', 8, 80, 11, 2.3, 2.3, 2.3, 1.7, 0, 0.8),
  ('Bílkoviny', 'Mozzarella Light', 9, 165, 19, 2, 1, 9, 6.3, 0, 0.7),
  ('Bílkoviny', 'Polotučný tvaroh 4%', 10, 94, 10.5, 3.8, 3.7, 4, 2.7, 0, 0.1),
  ('Bílkoviny', 'Eidam 20%', 11, 235, 32, 2, 2, 11, 7.2, 0, 1.3),
  ('Bílkoviny', 'Eidam 30%', 12, 260, 28.5, 0.5, 0.5, 16, 10, 0, 1.7),
  ('Bílkoviny', 'Parmezán / Grana Padano', 13, 378, 31, 0.6, 0, 28, 20, 0, 1.4),
  ('Bílkoviny', 'Řecký jogurt 5%', 14, 100, 8.4, 4.6, 4.4, 5.3, 3.5, 0, 0.09),
  ('Bílkoviny', 'Cottage', 15, 100, 11.5, 2.5, 2.5, 6, 4, 0, 0.9),
  ('Bílkoviny', 'Vejce', 16, 150, 12.5, 0.6, 0.3, 11.2, 3.3, 0, 0.3),
  ('Bílkoviny', 'Kefírové mléko', 17, 40, 3.3, 4, 3.8, 1, 0.6, 0, 0.1),
  ('Bílkoviny', 'Plnotučný tvaroh 8,4%', 18, 133, 8.9, 3.4, 3.4, 9, 6.2, 0, 0.1),
  ('Bílkoviny', 'Cheddar', 19, 415, 25, 0, 0, 35, 22, 0, 1.8),
  ('Bílkoviny', 'Krůtí prsa', 20, 105, 24, 0, 0, 1, 0.25, 0, 0.05),
  ('Bílkoviny', 'Treska', 21, 68, 15, 0.5, 0.5, 0.4, 0.2, 0, 0),
  ('Bílkoviny', 'Candát', 22, 83, 19, 0, 0, 1, 0.5, 0, 0),
  ('Bílkoviny', 'Králičí maso', 23, 170, 25, 0.26, 0, 7, 2.4, 0, 0),
  ('Bílkoviny', 'Hovězí zadní', 24, 135, 21, 0, 0, 5, 2.5, 0, 0.5),
  ('Bílkoviny', 'Vepřová panenka', 25, 115, 20, 0, 0, 3.5, 1.8, 0, 0.12),
  ('Bílkoviny', 'Kuřecí stehenní řízek', 26, 135, 20, 0, 0, 6, 2.5, 0, 0.2),
  ('Bílkoviny', 'Hovězí kýta', 27, 127, 22, 0.1, 0, 4, 2, 0, 0.05),
  ('Bílkoviny', 'Pstruh', 28, 140, 19, 0, 0, 8, 2.1, 0, 0),
  ('Bílkoviny', 'Losos', 29, 195, 21, 0, 0, 11, 3, 0, 0.1),
  ('Bílkoviny', 'Tofu', 30, 148, 16, 2, 1, 8, 2, 2, 0),
  ('Bílkoviny', 'Tempeh', 31, 185, 19, 8, 2.5, 9, 2, 2.5, 0.1);
