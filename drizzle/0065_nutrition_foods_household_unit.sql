-- Household-measure reference for the admin nutrition editor's gramáž
-- display ("≈ 1½ lžíce" next to the computed grams) — one natural
-- real-world unit per food, and how many grams that single unit represents.
-- Values are the trainer's own reviewed numbers (2026-09-29 session), not
-- a generic conversion table: oil/butter deliberately rounded down to 13 g
-- per lžíce (favours giving the client slightly less fat, never more), and
-- Tuňák/Mozzarella/Feta reference the trainer's actual recommended package
-- size rather than a per-spoon estimate. The three blended fruit-category
-- rows are left NULL — a single "kus"/"hrst" doesn't mean anything for a
-- row averaging meloun through citron.

ALTER TABLE nutrition_foods
  ADD COLUMN IF NOT EXISTS household_unit_label text,
  ADD COLUMN IF NOT EXISTS household_unit_grams double precision;

-- Bílkoviny --------------------------------------------------------------

UPDATE nutrition_foods SET household_unit_label = 'dlaň', household_unit_grams = 100
WHERE name IN (
  'Candát', 'Hovězí kýta', 'Hovězí zadní', 'Králičí maso', 'Krůtí prsa',
  'Kuřecí prsa', 'Kuřecí stehenní řízek', 'Losos', 'Pstruh', 'Treska',
  'Vepřová panenka', 'Tempeh', 'Tofu'
);

UPDATE nutrition_foods SET household_unit_label = 'plátek', household_unit_grams = 20
WHERE name IN ('Kuřecí šunka >90%', 'Vepřová šunka >90%', 'Cheddar', 'Eidam 20%', 'Eidam 30%');

UPDATE nutrition_foods SET household_unit_label = 'konzerva (pevný podíl)', household_unit_grams = 120
WHERE name = 'Tuňák ve vlastní šťávě';

UPDATE nutrition_foods SET household_unit_label = 'kus', household_unit_grams = 55
WHERE name = 'Vejce';

UPDATE nutrition_foods SET household_unit_label = 'bílek', household_unit_grams = 33
WHERE name = 'Vaječné bílky';

UPDATE nutrition_foods SET household_unit_label = 'lžíce nastrouhaného', household_unit_grams = 10
WHERE name = 'Parmezán / Grana Padano';

UPDATE nutrition_foods SET household_unit_label = 'kus (balení)', household_unit_grams = 125
WHERE name = 'Mozzarella Light';

UPDATE nutrition_foods SET household_unit_label = 'kus', household_unit_grams = 20
WHERE name = 'Tvarůžky';

UPDATE nutrition_foods SET household_unit_label = 'lžíce', household_unit_grams = 20
WHERE name IN ('Cottage', 'Cottage light', 'Odtučněný tvaroh', 'Polotučný tvaroh 4%', 'Plnotučný tvaroh 8,4%');

UPDATE nutrition_foods SET household_unit_label = 'kelímek', household_unit_grams = 150
WHERE name IN ('Řecký jogurt', 'Řecký jogurt 5%', 'Skyr 0%');

UPDATE nutrition_foods SET household_unit_label = 'sklenice', household_unit_grams = 250
WHERE name = 'Kefírové mléko';

-- Sacharidy ----------------------------------------------------------------

UPDATE nutrition_foods SET household_unit_label = 'lžíce (syrové)', household_unit_grams = 20
WHERE name IN (
  'Rýže', 'Bulgur', 'Kuskus', 'Quinoa', 'Těstoviny', 'Těstoviny kukuřičné',
  'Těstoviny rýžové', 'Cizrna', 'Čočka červená', 'Čočka hnědá', 'Fazole'
);

UPDATE nutrition_foods SET household_unit_label = 'hrst', household_unit_grams = 60
WHERE name = 'Gnocci';

UPDATE nutrition_foods SET household_unit_label = 'lžíce', household_unit_grams = 15
WHERE name IN ('Ovesné vločky', 'Müsli - bez přidaného cukru');

UPDATE nutrition_foods SET household_unit_label = 'kus', household_unit_grams = 150
WHERE name = 'Brambory';

UPDATE nutrition_foods SET household_unit_label = 'kus', household_unit_grams = 130
WHERE name = 'Batáty';

UPDATE nutrition_foods SET household_unit_label = 'kus', household_unit_grams = 50
WHERE name IN ('Celozrnné pečivo', 'Tortilla celozrnná');

UPDATE nutrition_foods SET household_unit_label = 'plátek', household_unit_grams = 25
WHERE name IN ('Celozrnný toustový chléb', 'Žitný chléb');

UPDATE nutrition_foods SET household_unit_label = 'kus', household_unit_grams = 10
WHERE name = 'Knäckebrot';

UPDATE nutrition_foods SET household_unit_label = 'kus', household_unit_grams = 9
WHERE name IN ('Kukuřičné chlebíčky', 'Rýžové chlebíčky');

UPDATE nutrition_foods SET household_unit_label = 'sklenice', household_unit_grams = 250
WHERE name = 'Mléko 1,5%';

-- Tuky -----------------------------------------------------------------

UPDATE nutrition_foods SET household_unit_label = 'lžíce', household_unit_grams = 13
WHERE name IN ('Olivový / řepkový / slunečnicový olej', 'Máslo');

UPDATE nutrition_foods SET household_unit_label = 'kus', household_unit_grams = 150
WHERE name = 'Avokádo';

UPDATE nutrition_foods SET household_unit_label = 'hrst', household_unit_grams = 30
WHERE name = 'Ořechy a semínka';

UPDATE nutrition_foods SET household_unit_label = 'lžíce', household_unit_grams = 12
WHERE name = 'Chia semínka';

UPDATE nutrition_foods SET household_unit_label = 'lžíce', household_unit_grams = 16
WHERE name = 'Ořechové máslo';

UPDATE nutrition_foods SET household_unit_label = 'lžíce', household_unit_grams = 15
WHERE name IN ('Pesto bazalkové', 'Pesto červené', 'Smetana na vaření 12%');

UPDATE nutrition_foods SET household_unit_label = 'balení', household_unit_grams = 200
WHERE name = 'Feta / Balkánský sýr';

UPDATE nutrition_foods SET household_unit_label = 'lžíce', household_unit_grams = 20
WHERE name IN ('Lučina / Žervé', 'Lučina linie', 'Pomazánkové máslo');
