-- Druh suroviny (Maso, Ryby, Pečivo, Přílohy, Ovoce, Oleje a máslo, ...)
-- so the client's meal tables can group foods the way people think about
-- them instead of one long list. The order of the druhy within a macro is
-- FOOD_GROUP_ORDER in lib/nutrition-food-groups.ts; a food without one
-- (a new catalog entry nobody has assigned yet) is listed under "Ostatní".
-- Matched by name, so a food added on production under another name just
-- stays without a druh until it's set.
ALTER TABLE "nutrition_foods" ADD COLUMN IF NOT EXISTS "food_group" text;--> statement-breakpoint
UPDATE "nutrition_foods" SET "food_group" = 'Maso' WHERE macro = 'Bílkoviny' AND (name IN ('Hovězí kýta', 'Hovězí zadní', 'Králičí maso', 'Krůtí prsa', 'Kuřecí prsa', 'Kuřecí stehenní řízek', 'Vepřová panenka'));
--> statement-breakpoint
UPDATE "nutrition_foods" SET "food_group" = 'Ryby' WHERE macro = 'Bílkoviny' AND (name IN ('Candát', 'Losos', 'Pstruh', 'Treska', 'Tuňák ve vlastní šťávě'));
--> statement-breakpoint
UPDATE "nutrition_foods" SET "food_group" = 'Vejce' WHERE macro = 'Bílkoviny' AND (name IN ('Vejce', 'Vaječné bílky'));
--> statement-breakpoint
UPDATE "nutrition_foods" SET "food_group" = 'Šunka' WHERE macro = 'Bílkoviny' AND (name IN ('Kuřecí šunka >90%', 'Vepřová šunka >90%'));
--> statement-breakpoint
UPDATE "nutrition_foods" SET "food_group" = 'Mléčné výrobky' WHERE macro = 'Bílkoviny' AND (name IN ('Cottage', 'Cottage light', 'Odtučněný tvaroh', 'Polotučný tvaroh 4%', 'Plnotučný tvaroh 8,4%', 'Řecký jogurt', 'Řecký jogurt 5%', 'Skyr 0%', 'Kefírové mléko'));
--> statement-breakpoint
UPDATE "nutrition_foods" SET "food_group" = 'Sýry' WHERE macro = 'Bílkoviny' AND (name IN ('Eidam 20%', 'Eidam 30%', 'Mozzarella Light', 'Parmezán / Grana Padano', 'Tvarůžky', 'Cheddar'));
--> statement-breakpoint
UPDATE "nutrition_foods" SET "food_group" = 'Rostlinné' WHERE macro = 'Bílkoviny' AND (name IN ('Tempeh', 'Tofu'));
--> statement-breakpoint
UPDATE "nutrition_foods" SET "food_group" = 'Pečivo' WHERE macro = 'Sacharidy' AND (name IN ('Celozrnné pečivo', 'Celozrnný toustový chléb', 'Žitný chléb', 'Tortilla celozrnná', 'Knäckebrot', 'Kukuřičné chlebíčky', 'Rýžové chlebíčky'));
--> statement-breakpoint
UPDATE "nutrition_foods" SET "food_group" = 'Vločky a müsli' WHERE macro = 'Sacharidy' AND (name IN ('Ovesné vločky', 'Müsli - bez přidaného cukru'));
--> statement-breakpoint
UPDATE "nutrition_foods" SET "food_group" = 'Přílohy' WHERE macro = 'Sacharidy' AND (name IN ('Rýže', 'Těstoviny', 'Těstoviny kukuřičné', 'Těstoviny rýžové', 'Kuskus', 'Bulgur', 'Quinoa', 'Gnocci', 'Brambory', 'Batáty'));
--> statement-breakpoint
UPDATE "nutrition_foods" SET "food_group" = 'Luštěniny' WHERE macro = 'Sacharidy' AND (name IN ('Cizrna', 'Čočka červená', 'Čočka hnědá', 'Fazole'));
--> statement-breakpoint
UPDATE "nutrition_foods" SET "food_group" = 'Ovoce' WHERE macro = 'Sacharidy' AND (name LIKE 'Bobule, citrusy a peckovice%' OR name LIKE 'Klasické a tropické ovoce%' OR name LIKE 'Sladké a exotické ovoce%');
--> statement-breakpoint
UPDATE "nutrition_foods" SET "food_group" = 'Mléčné výrobky' WHERE macro = 'Sacharidy' AND (name IN ('Mléko 1,5%'));
--> statement-breakpoint
UPDATE "nutrition_foods" SET "food_group" = 'Oleje a máslo' WHERE macro = 'Tuky' AND (name IN ('Olivový / řepkový / slunečnicový olej', 'Máslo'));
--> statement-breakpoint
UPDATE "nutrition_foods" SET "food_group" = 'Ořechy a semínka' WHERE macro = 'Tuky' AND (name IN ('Ořechy a semínka', 'Ořechové máslo', 'Chia semínka'));
--> statement-breakpoint
UPDATE "nutrition_foods" SET "food_group" = 'Sýry a pomazánky' WHERE macro = 'Tuky' AND (name IN ('Feta / Balkánský sýr', 'Lučina / Žervé', 'Lučina linie', 'Pomazánkové máslo'));
--> statement-breakpoint
UPDATE "nutrition_foods" SET "food_group" = 'Ostatní' WHERE macro = 'Tuky' AND (name IN ('Avokádo', 'Pesto bazalkové', 'Pesto červené', 'Smetana na vaření 12%'));
