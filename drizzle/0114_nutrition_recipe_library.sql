-- Recepty: one shared library of recipes, written with Martin (in Claude
-- Code) and stored here, the same on every database, plus each client's own
-- recipes (client_id set). A recipe names its
-- foods (with a recipe-friendly label) and how they split each slot
-- (bílkoviny / sacharidy / tuky, e.g. ⅔ tvaroh + ⅓ jogurt, as the plan's
-- tables allow), never amounts: each client sees their own grams from
-- their plan (recipeForClient in src/lib/recipe-library.ts), and only
-- recipes that fit them (all foods in that jídlo, none they don't eat,
-- skóre adds up). Foods are matched by catalog name; one missing from a
-- catalog just hides the recipe there.
CREATE TABLE IF NOT EXISTS "nutrition_recipe_library" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "meal_types" text[] NOT NULL,
  "title" text NOT NULL,
  "intro" text,
  "minutes" integer NOT NULL,
  "extras" text,
  "tip" text,
  -- Photo path under /public (e.g. /recepty/losos-batat.jpg), added when Martin sends one.
  "image" text,
  "steps" jsonb NOT NULL,
  "ingredients" jsonb NOT NULL,
  "tuky_score" integer,
  -- Null = our shared library. Set = a client's own recipe ("Přidat vlastní
  -- recept" on a jídlo's page), seen only by that client (and their trainer).
  "client_id" uuid REFERENCES "clients"("id") ON DELETE cascade,
  "active" boolean DEFAULT true NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
ALTER TABLE "nutrition_recipe_library" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "nutrition_recipe_library_select_client" ON "nutrition_recipe_library" AS PERMISSIVE FOR SELECT TO "authenticated" USING (client_id IS NULL OR client_id = current_client_id());--> statement-breakpoint
CREATE POLICY "nutrition_recipe_library_select_provider" ON "nutrition_recipe_library" AS PERMISSIVE FOR SELECT TO "authenticated" USING (client_id IS NULL OR client_id IN (
        select id from clients
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "nutrition_recipe_library_insert_client" ON "nutrition_recipe_library" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (client_id = current_client_id());--> statement-breakpoint
CREATE POLICY "nutrition_recipe_library_update_client" ON "nutrition_recipe_library" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (client_id = current_client_id()) WITH CHECK (client_id = current_client_id());--> statement-breakpoint
CREATE POLICY "nutrition_recipe_library_delete_client" ON "nutrition_recipe_library" AS PERMISSIVE FOR DELETE TO "authenticated" USING (client_id = current_client_id());--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Snídaně'], 'Skyr s ovesnými vločkami a ořechy', 'Rychlá snídaně, která tě zasytí na celé dopoledne. Večer ji můžeš připravit dopředu.', 5, 'skořice, vanilka', NULL,
  '["Ovesné vločky dej do misky a zalij je horkou vodou tak, aby byly jen ponořené.", "Nech je pár minut nabobtnat.", "Vmíchej skyr a dochuť skořicí nebo vanilkou.", "Ořechy nahrubo nasekej a nasyp je navrch."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Skyr 0%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'skyr'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Ovesné vločky' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'ovesné vločky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Ořechy a semínka' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'ořechy nebo semínka')),
  1, 0
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Snídaně', 'Dopolední svačina', 'Odpolední svačina'], 'Tvarohová miska s ovocem', 'Krémový tvaroh s čerstvým ovocem. Hodí se k snídani i jako svačina.', 5, 'skořice, vanilka', NULL,
  '["Tvaroh rozmíchej s jogurtem dohladka. Když je moc hustý, přidej lžíci vody.", "Ovoce omyj a nakrájej na menší kousky.", "Tvarohovou směs dej do misky a navrch rozlož ovoce.", "Pokapej ořechovým máslem a posyp skořicí."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Odtučněný tvaroh' LIMIT 1), 'slot', 'Bílkoviny', 'share', 0.6667, 'label', 'odtučněný tvaroh'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Řecký jogurt' LIMIT 1), 'slot', 'Bílkoviny', 'share', 0.3333, 'label', 'řecký jogurt'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name LIKE 'Klasické a tropické ovoce%' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'ovoce (jablko, kiwi, mango, borůvky)'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Ořechové máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'ořechové máslo')),
  2, 1
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Snídaně', 'Večeře'], 'Míchaná vajíčka s pečivem a rajčaty', 'Klasická teplá snídaně z pár surovin, hotová za deset minut.', 10, 'rajčata, pažitka, sůl, pepř', NULL,
  '["Vejce rozklepni do misky, osol a prošlehej vidličkou.", "Nalij je na rozehřátou nepřilnavou pánev a za stálého míchání nech zatáhnout, aby zůstala vláčná.", "Pečivo nakrájej a rajčata rozkrájej na plátky.", "Vajíčka dej k pečivu, posyp pažitkou a opepři."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Vejce' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'vejce'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Celozrnné pečivo' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnné pečivo')),
  NULL, 2
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Snídaně', 'Dopolední svačina', 'Odpolední svačina'], 'Rýžové chlebíčky se šunkou a lučinou', 'Křupavá snídaně nebo svačina, kterou připravíš za pár minut.', 5, 'okurka, ředkvičky, pažitka, pepř', NULL,
  '["Rýžové chlebíčky potři tenkou vrstvou lučiny.", "Na každý polož plátek šunky.", "Okurku nebo ředkvičky nakrájej na tenká kolečka a rozlož je navrch.", "Posyp pažitkou a opepři."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuřecí šunka >90%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'kuřecí šunka'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Rýžové chlebíčky' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'rýžové chlebíčky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Lučina / Žervé' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'lučina')),
  2, 3
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Snídaně'], 'Bílková omeleta se špenátem', 'Lehká omeleta plná bílkovin s křupavým toastem.', 15, 'baby špenát, rajče, sůl, pepř, oregano', NULL,
  '["Na pánvi rozehřej olej a krátce na něm orestuj špenát, až zavadne.", "Bílky osol, opepři a prošlehej, pak je nalij na špenát.", "Pánev přikryj a nech omeletu na mírném ohni zatáhnout.", "Mezitím opeč toast a nakrájej rajče.", "Omeletu přelož napůl a podávej s toastem a rajčetem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Vaječné bílky' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'vaječné bílky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Celozrnný toustový chléb' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnný toustový chléb'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olivový olej')),
  1, 4
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Dopolední svačina', 'Odpolední svačina'], 'Řecký jogurt s ovocem a semínky', 'Osvěžující svačina, hotová za tři minuty.', 3, 'skořice', NULL,
  '["Jogurt dej do misky.", "Ovoce omyj, větší kusy rozkrájej a přidej ho k jogurtu.", "Posyp ořechy nebo semínky a skořicí."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Řecký jogurt' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'řecký jogurt'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name LIKE 'Bobule, citrusy a peckovice%' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'bobule nebo citrusy (jahody, maliny, pomeranč)'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Ořechy a semínka' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'ořechy nebo semínka')),
  2, 5
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Dopolední svačina', 'Odpolední svačina'], 'Cottage na knäckebrotu', 'Slaná svačina s čerstvou zeleninou.', 5, 'rajče, okurka, pažitka, pepř', NULL,
  '["Knäckebrot potři cottage.", "Rajče nebo okurku nakrájej na plátky a rozlož je navrch.", "Posyp nasekanou pažitkou a opepři."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Cottage' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'cottage'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Knäckebrot' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'knäckebrot')),
  NULL, 6
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Dopolední svačina', 'Odpolední svačina'], 'Tvarůžky na žitném chlebu', 'Česká klasika s cibulkou a kmínem.', 5, 'cibule, kmín, sladká paprika', NULL,
  '["Chléb namaž tenkou vrstvou másla.", "Tvarůžky nakrájej na plátky a rozlož je na chléb.", "Cibuli nakrájej nadrobno a posyp jí tvarůžky.", "Dochuť kmínem nebo sladkou paprikou."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tvarůžky' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'olomoucké tvarůžky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Žitný chléb' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'žitný chléb'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'máslo')),
  1, 7
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Dopolední svačina', 'Odpolední svačina'], 'Skyr s banánem a ořechovým máslem', 'Sladká svačina, která chutná jako dezert.', 3, 'skořice, kakao bez cukru', NULL,
  '["Skyr dej do misky a případně ho rozmíchej s trochou vody.", "Banán nakrájej na kolečka a přidej ho ke skyru.", "Navrch dej ořechové máslo a posyp skořicí nebo kakaem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Skyr 0%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'skyr'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name LIKE 'Sladké a exotické ovoce%' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'banán nebo jiné sladké ovoce'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Ořechové máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'ořechové máslo')),
  2, 8
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Kuřecí prsa s rýží a zeleninou', 'Základní oběd, který neomrzí, když střídáš koření a zeleninu.', 25, 'paprika, cuketa nebo brokolice, česnek, sůl, pepř, koření na kuře', NULL,
  '["Rýži propláchni a uvař podle návodu na obalu.", "Kuřecí prsa nakrájej na nudličky a okořeň.", "Na pánvi rozehřej olej a maso opékej zhruba 5 minut, dokud nebude propečené.", "Přidej nakrájenou zeleninu a česnek a orestuj je 3 až 4 minuty.", "Podávej s rýží."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuřecí prsa' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'kuřecí prsa'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Rýže' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'rýže'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olivový olej')),
  2, 9
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Losos s pečenými batáty', 'Jednoduché jídlo z jednoho plechu.', 35, 'brokolice, citron, kopr, sůl, pepř', NULL,
  '["Troubu předehřej na 200 °C.", "Batáty oloupej, nakrájej na hranolky, promíchej s olejem, osol a rozlož na plech.", "Peč je zhruba 15 minut.", "Přidej na plech lososa a brokolici, osol, opepři a peč dalších 12 minut.", "Podávej s citronem a koprem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Losos' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'losos'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Batáty' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'batáty'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olivový olej')),
  1, 10
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Těstoviny s tuňákem a pestem', 'Rychlé těstoviny na každý den.', 15, 'cherry rajčata, rukola, pepř', NULL,
  '["Těstoviny uvař v osolené vodě podle návodu.", "Sceď je a ještě teplé promíchej s pestem.", "Přidej okapaného tuňáka a rozpůlená cherry rajčata.", "Navrch dej hrst rukoly a opepři."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tuňák ve vlastní šťávě' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'tuňák ve vlastní šťávě'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Těstoviny' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'těstoviny'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Pesto bazalkové' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'bazalkové pesto')),
  1, 11
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Dušené hovězí na cibulce s bramborem', 'Poctivé dušené hovězí, jako od babičky.', 75, 'cibule, kmín, majoránka, sůl, pepř, zelený salát', NULL,
  '["Maso nakrájej na kostky.", "Na oleji osmahni nadrobno nakrájenou cibuli dozlatova.", "Přidej maso a opeč ho ze všech stran.", "Okořeň kmínem a majoránkou, podlij trochou vody a pod pokličkou duš zhruba hodinu doměkka.", "Mezitím uvař brambory a podávej je s máslem a zeleným salátem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Hovězí kýta' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'hovězí kýta'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Brambory' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'brambory'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 0.5, 'label', 'olivový olej'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Máslo' LIMIT 1), 'slot', 'Tuky', 'share', 0.5, 'label', 'máslo')),
  2, 12
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Tofu s kuskusem a zeleninou', 'Rostlinný oběd s asijskou chutí.', 20, 'zelenina (paprika, mrkev, brokolice), sójová omáčka, zázvor, česnek, chilli', NULL,
  '["Kuskus zalij horkou osolenou vodou, přikryj a nech 5 minut nabobtnat.", "Tofu osuš papírovou utěrkou a nakrájej na kostky.", "Opeč ho na nepřilnavé pánvi dozlatova.", "Přidej nakrájenou zeleninu, česnek a zázvor a krátce orestuj.", "Dochuť sójovou omáčkou a podávej s kuskusem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tofu' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'tofu'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuskus' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'kuskus')),
  NULL, 13
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Krůtí salát s quinoou, cizrnou a fetou', 'Středomořský salát, který vydrží i v krabičce.', 30, 'okurka, cherry rajčata, červená cibule, petržel, citron', NULL,
  '["Cizrnu přes noc namoč a uvař doměkka, nebo použij sterilovanou a propláchni ji.", "Quinou propláchni a uvař podle návodu.", "Krůtí maso okořeň, opeč na nepřilnavé pánvi bez tuku a nakrájej.", "Zeleninu nakrájej a smíchej ji s quinoou, cizrnou a masem.", "Navrch rozdrob fetu a zakápni citronem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Krůtí prsa' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'krůtí prsa'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Quinoa' LIMIT 1), 'slot', 'Sacharidy', 'share', 0.6667, 'label', 'quinoa'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Cizrna' LIMIT 1), 'slot', 'Sacharidy', 'share', 0.3333, 'label', 'cizrna'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Feta / Balkánský sýr' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'feta')),
  1, 14
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Treska s bramborovou kaší', 'Jemná ryba s domácí bramborovou kaší.', 30, 'citron, petržel, mrkev, sůl, pepř', NULL,
  '["Brambory oloupej, nakrájej a uvař v osolené vodě doměkka.", "Sceď je a rozmačkej s máslem a trochou horké vody nebo vývaru.", "Tresku osol, opepři a peč 12 až 15 minut na 200 °C, nebo ji opeč na nepřilnavé pánvi.", "Mrkev nastrouhej a zakápni citronem.", "Podávej rybu s kaší a mrkvovým salátem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Treska' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'treska'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Brambory' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'brambory'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'máslo')),
  2, 15
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Salát s tuňákem a fazolemi', 'Sytý salát skoro bez vaření.', 10, 'ledový salát, rajčata, okurka, červená cibule, ocet, sůl, pepř', NULL,
  '["Fazole uvař, nebo použij sterilované a propláchni je.", "Salát natrhej, rajčata a okurku nakrájej a cibuli nakrájej nadrobno.", "Smíchej zeleninu s fazolemi a okapaným tuňákem.", "Zakápni olejem a octem, osol a opepři."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tuňák ve vlastní šťávě' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'tuňák ve vlastní šťávě'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Fazole' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'fazole'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olivový olej')),
  1, 16
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Večeře', 'Snídaně'], 'Tvarohová pomazánka s pečivem', 'Domácí pomazánka k večeři nebo k snídani.', 10, 'pažitka, ředkvičky, sůl, pepř', NULL,
  '["Tvaroh rozmíchej s lučinou dohladka.", "Pažitku nasekej a ředkvičky nakrájej nadrobno.", "Vmíchej je do pomazánky, osol a opepři.", "Podávej s pečivem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Odtučněný tvaroh' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'odtučněný tvaroh'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Celozrnné pečivo' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnné pečivo'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Lučina linie' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'lučina')),
  2, 17
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Snídaně', 'Dopolední svačina', 'Odpolední svačina'], 'Kefírové smoothie s ovocem', 'Osvěžující smoothie na rychlou snídani nebo svačinu.', 5, 'skořice, led', NULL,
  '["Ovoce oloupej a nakrájej na kousky.", "Dej ho do mixéru, zalij kefírem a přidej pár kostek ledu.", "Rozmixuj dohladka a dochuť skořicí."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kefírové mléko' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'kefírové mléko'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name LIKE 'Klasické a tropické ovoce%' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'ovoce (banán, mango, borůvky)')),
  NULL, 18
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Snídaně', 'Dopolední svačina', 'Odpolední svačina'], 'Hustý jogurt s malinami', 'Krémový jogurt s kyselkavým ovocem.', 3, 'skořice, citronová kůra', NULL,
  '["Jogurt dej do misky.", "Ovoce omyj a větší kusy rozkrájej.", "Přidej ovoce k jogurtu a posyp skořicí nebo nastrouhanou citronovou kůrou."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Řecký jogurt 5%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'řecký jogurt'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name LIKE 'Bobule, citrusy a peckovice%' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'maliny, jahody nebo borůvky')),
  NULL, 19
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Snídaně'], 'Snídaňová tortilla s bílky a avokádem', 'Teplý snídaňový wrap s vajíčkem a avokádem.', 15, 'rajče, jarní cibulka, sůl, pepř, chilli', NULL,
  '["Bílky osol, opepři a usmaž je na nepřilnavé pánvi jako míchaná vejce.", "Tortillu krátce ohřej na suché pánvi.", "Avokádo rozmačkej vidličkou a potři jím tortillu.", "Přidej bílky, nakrájené rajče a jarní cibulku a zaroluj."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Vaječné bílky' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'vaječné bílky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tortilla celozrnná' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnná tortilla'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Avokádo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'avokádo')),
  1, 20
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Snídaně', 'Dopolední svačina', 'Odpolední svačina'], 'Toast s cottage a avokádem', 'Jednoduchý toast, který zasytí.', 5, 'rajče, chilli vločky, sůl, pepř', NULL,
  '["Toast opeč dozlatova.", "Avokádo rozmačkej vidličkou, osol a opepři.", "Toast potři avokádem a navrch dej cottage.", "Doplň plátky rajčete a posyp chilli vločkami."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Cottage light' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'cottage light'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Celozrnný toustový chléb' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnný toustový chléb'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Avokádo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'avokádo')),
  1, 21
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Snídaně', 'Dopolední svačina', 'Odpolední svačina'], 'Žitný chléb se šunkou a máslem', 'Klasický chléb se šunkou a čerstvou zeleninou.', 5, 'okurka, rajče, pažitka', NULL,
  '["Chléb namaž tenkou vrstvou másla.", "Na chléb rozlož plátky šunky.", "Doplň nakrájenou okurkou nebo rajčetem a posyp pažitkou."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Vepřová šunka >90%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'šunka'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Žitný chléb' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'žitný chléb'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'máslo')),
  1, 22
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Snídaně'], 'Ovesné lívance s tvarohem', 'Nadýchané lívance bez mouky, sladké i bez cukru.', 20, 'skořice, vanilka', NULL,
  '["Vločky rozmixuj na jemnou mouku.", "Přidej bílky, tvaroh, špetku prášku do pečiva a skořici a promíchej na husté těsto.", "Pánev potři olejem a na mírném ohni smaž malé lívance z obou stran dozlatova.", "Posyp skořicí a podávej."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Vaječné bílky' LIMIT 1), 'slot', 'Bílkoviny', 'share', 0.6667, 'label', 'vaječné bílky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Odtučněný tvaroh' LIMIT 1), 'slot', 'Bílkoviny', 'share', 0.3333, 'label', 'odtučněný tvaroh'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Ovesné vločky' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'ovesné vločky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olej na smažení')),
  1, 23
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Snídaně', 'Dopolední svačina', 'Odpolední svačina'], 'Chia pudink se skyrem a ovocem', 'Pudink, který si připravíš večer a ráno je hotový.', 5, 'vanilka, skořice', NULL,
  '["Chia semínka zalij trochou vody a nech je aspoň 15 minut nabobtnat, nejlépe přes noc v lednici.", "Vmíchej skyr a dochuť vanilkou.", "Ovoce nakrájej a rozlož ho navrch."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Skyr 0%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'skyr'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name LIKE 'Klasické a tropické ovoce%' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'ovoce (mango, kiwi, jablko)'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Chia semínka' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'chia semínka')),
  2, 24
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Snídaně', 'Dopolední svačina', 'Odpolední svačina'], 'Kukuřičné chlebíčky s eidamem', 'Lehká slaná snídaně nebo svačina.', 5, 'paprika, okurka, pažitka', NULL,
  '["Chlebíčky potři pomazánkovým máslem.", "Na každý dej plátek eidamu.", "Doplň proužky papriky nebo okurky a posyp pažitkou."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Eidam 20%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'eidam 20 %'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kukuřičné chlebíčky' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'kukuřičné chlebíčky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Pomazánkové máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'pomazánkové máslo')),
  2, 25
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Snídaně'], 'Tvaroh s ovesnými vločkami a skořicí', 'Sytá snídaně z tvarohu a vloček.', 5, 'skořice, vanilka', NULL,
  '["Vločky zalij horkou vodou a nech je pár minut nabobtnat.", "Tvaroh rozmíchej dohladka.", "Smíchej tvaroh s vločkami a dochuť skořicí a vanilkou."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Polotučný tvaroh 4%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'polotučný tvaroh'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Ovesné vločky' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'ovesné vločky')),
  NULL, 26
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Snídaně', 'Večeře'], 'Caprese s mozzarellou a pečivem', 'Rajčata, mozzarella a bazalka po italsku.', 5, 'rajčata, čerstvá bazalka, balsamico, sůl, pepř', NULL,
  '["Rajčata a mozzarellu nakrájej na plátky.", "Střídavě je rozlož na talíř.", "Pokapej pestem a balsamikem, osol, opepři a ozdob bazalkou.", "Podávej s pečivem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Mozzarella Light' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'mozzarella light'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Celozrnné pečivo' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnné pečivo'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Pesto bazalkové' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'bazalkové pesto')),
  1, 27
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Dopolední svačina', 'Odpolední svačina'], 'Cottage dip se zeleninou a knäckebrotem', 'Svačina na chroupání se zeleninou.', 10, 'mrkev, okurka, paprika, česnek, kopr, sůl', NULL,
  '["Cottage rozmíchej s lučinou, prolisovaným česnekem a nasekaným koprem.", "Osol podle chuti.", "Zeleninu nakrájej na hranolky.", "Namáčej zeleninu a knäckebrot do dipu."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Cottage light' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'cottage light'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Knäckebrot' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'knäckebrot'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Lučina / Žervé' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'lučina')),
  1, 28
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Dopolední svačina', 'Odpolední svačina', 'Snídaně'], 'Tuňáková pomazánka na rýžových chlebíčkách', 'Rychlá pomazánka z tuňáka v konzervě.', 10, 'červená cibule, kyselá okurka, hořčice, pepř', NULL,
  '["Tuňáka nech okapat a rozmělni ho vidličkou.", "Smíchej ho s lučinou, kapkou hořčice a nadrobno nakrájenou cibulí a okurkou.", "Opepři a natři na chlebíčky."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tuňák ve vlastní šťávě' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'tuňák ve vlastní šťávě'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Rýžové chlebíčky' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'rýžové chlebíčky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Lučina / Žervé' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'lučina')),
  2, 29
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Dopolední svačina', 'Odpolední svačina'], 'Banánové smoothie s jogurtem', 'Hutné smoothie, které zastoupí svačinu.', 5, 'skořice, kakao bez cukru, led', NULL,
  '["Banán oloupej a nalámej do mixéru.", "Přidej jogurt, ořechové máslo, trochu vody a pár kostek ledu.", "Rozmixuj dohladka a dochuť skořicí nebo kakaem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Řecký jogurt' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'řecký jogurt'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name LIKE 'Sladké a exotické ovoce%' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'banán'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Ořechové máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'ořechové máslo')),
  2, 30
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Dopolední svačina', 'Odpolední svačina', 'Večeře'], 'Šunková tortilla s okurkou', 'Studený wrap, který se dobře nosí s sebou.', 5, 'okurka, ledový salát, hořčice', NULL,
  '["Tortillu potři pomazánkovým máslem a kapkou hořčice.", "Rozlož na ni salát, plátky šunky a nakrájenou okurku.", "Pevně zaroluj a rozkroj napůl."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuřecí šunka >90%' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'kuřecí šunka'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tortilla celozrnná' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnná tortilla'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Pomazánkové máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'pomazánkové máslo')),
  1, 31
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Dopolední svačina', 'Odpolední svačina'], 'Domácí hummus s jogurtem a zeleninou', 'Hummus z cizrny, zjemněný jogurtem.', 15, 'česnek, citron, kmín, paprika, mrkev, okurka, sůl', NULL,
  '["Cizrnu namoč a uvař doměkka, nebo použij sterilovanou a propláchni ji.", "Rozmixuj ji s olejem, česnekem, citronovou šťávou, kmínem a trochou vody.", "Vmíchej jogurt a osol.", "Podávej se zeleninou nakrájenou na hranolky."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Řecký jogurt' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'řecký jogurt'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Cizrna' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'cizrna'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olivový olej')),
  1, 32
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Kuřecí stehna s bramborami z trouby', 'Celý oběd na jednom plechu.', 50, 'cibule, česnek, rozmarýn, paprika, sůl, pepř', NULL,
  '["Troubu předehřej na 200 °C.", "Brambory nakrájej na měsíčky a smíchej s olejem, solí, paprikou a rozmarýnem.", "Maso okořeň a dej ho na plech mezi brambory spolu s cibulí a česnekem.", "Peč zhruba 40 minut, v půlce brambory promíchej."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuřecí stehenní řízek' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'kuřecí stehenní řízky'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Brambory' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'brambory'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olivový olej')),
  2, 33
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Vepřová panenka s bulgurem a zeleninou', 'Šťavnatá panenka s rychlou přílohou.', 30, 'cuketa, paprika, cibule, tymián, sůl, pepř', NULL,
  '["Bulgur uvař podle návodu.", "Panenku nakrájej na medailonky, osol, opepři a opeč na oleji z obou stran.", "Na stejné pánvi orestuj nakrájenou zeleninu s tymiánem.", "Podávej maso se zeleninou a bulgurem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Vepřová panenka' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'vepřová panenka'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Bulgur' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'bulgur'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olivový olej')),
  1, 34
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Pstruh na másle s bramborem', 'Pstruh pečený na másle s petrželkou.', 35, 'citron, petržel, česnek, okurkový salát, sůl', NULL,
  '["Brambory oloupej a uvař v osolené vodě.", "Pstruha osol, do břicha dej plátky citronu a petržel.", "Peč ho zhruba 20 minut na 200 °C a ke konci ho přelij rozpuštěným máslem s česnekem.", "Podávej s brambory a okurkovým salátem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Pstruh' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'pstruh'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Brambory' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'brambory'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'máslo')),
  2, 35
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Candát na másle s rýží', 'Jemné filé s citronem a rýží.', 25, 'citron, petržel, dušená zelenina, sůl, pepř', NULL,
  '["Rýži uvař podle návodu.", "Candáta osol a opepři.", "Na pánvi rozpusť máslo a filé opeč nejdřív stranou s kůží, pak ho krátce otoč.", "Podávej s rýží, citronem a dušenou zeleninou."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Candát' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'candát'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Rýže' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'rýže'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'máslo')),
  2, 36
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Králík na smetaně s těstovinami', 'Jemné maso v krémové omáčce.', 60, 'cibule, mrkev, celer, bobkový list, nové koření, sůl, pepř', NULL,
  '["Maso osol a opeč na nepřilnavé pánvi dozlatova.", "Přidej nakrájenou zeleninu, koření a trochu vody a duš pod pokličkou doměkka.", "Zeleninu rozmixuj se smetanou na omáčku a maso v ní prohřej.", "Podávej s uvařenými těstovinami."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Králičí maso' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'králičí maso'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Těstoviny' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'těstoviny'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Smetana na vaření 12%' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'smetana na vaření')),
  1, 37
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Hovězí s rýžovými nudlemi a zeleninou', 'Rychlé hovězí na pánvi po asijsku.', 20, 'paprika, mrkev, jarní cibulka, zázvor, česnek, sójová omáčka', NULL,
  '["Nudle zalij horkou vodou podle návodu a sceď.", "Maso nakrájej na tenké nudličky a na rozpáleném oleji ho krátce opeč.", "Přidej zeleninu, zázvor a česnek a restuj 3 minuty.", "Vmíchej nudle a dochuť sójovou omáčkou."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Hovězí zadní' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'hovězí zadní'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Těstoviny rýžové' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'rýžové nudle'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olej')),
  2, 38
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Krůtí kari s rýží', 'Jemné kari se smetanou.', 30, 'cibule, kari koření, kurkuma, zázvor, špenát, sůl', NULL,
  '["Rýži uvař podle návodu.", "Maso nakrájej na kostky a opeč na nepřilnavé pánvi s cibulí.", "Přidej kari, kurkumu a zázvor, podlij trochou vody a chvíli duš.", "Vmíchej smetanu a špenát, krátce prohřej a podávej s rýží."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Krůtí prsa' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'krůtí prsa'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Rýže' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'rýže'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Smetana na vaření 12%' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'smetana na vaření')),
  2, 39
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Teplý čočkový salát s tuňákem', 'Sytý salát z červené čočky.', 20, 'rajčata, červená cibule, petržel, citron, sůl, pepř', NULL,
  '["Čočku propláchni a uvař doměkka, zhruba 10 minut.", "Sceď ji a smíchej s olejem a citronovou šťávou.", "Přidej nakrájená rajčata, cibuli a okapaného tuňáka.", "Posyp petrželí, osol a opepři."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tuňák ve vlastní šťávě' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'tuňák ve vlastní šťávě'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Čočka červená' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'červená čočka'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olivový olej')),
  1, 40
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Tempeh s quinoou a zeleninou', 'Rostlinná miska s opečeným tempehem.', 25, 'brokolice, mrkev, sójová omáčka, česnek', NULL,
  '["Quinou propláchni a uvař podle návodu.", "Tempeh nakrájej na plátky a opeč na nepřilnavé pánvi dozlatova.", "Zeleninu podus nebo uvař v páře.", "Vše dej do misky a pokapej sójovou omáčkou s česnekem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tempeh' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'tempeh'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Quinoa' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'quinoa')),
  NULL, 41
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Losos s kuskusem a pečenou zeleninou', 'Pečený losos s rychlou přílohou.', 30, 'cuketa, cherry rajčata, citron, kopr, sůl, pepř', NULL,
  '["Troubu předehřej na 200 °C.", "Zeleninu nakrájej a peč ji 10 minut na plechu s pečicím papírem.", "Přidej osoleného lososa a peč dalších 12 minut.", "Kuskus zalij horkou vodou a nech nabobtnat, podávej s rybou a zeleninou."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Losos' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'losos'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuskus' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'kuskus')),
  NULL, 42
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Gnocchi s kuřetem a pestem', 'Rychlé gnocchi s bazalkovým pestem.', 20, 'cherry rajčata, baby špenát, pepř', NULL,
  '["Gnocchi uvař podle návodu a sceď.", "Kuře nakrájej na kousky, okořeň a opeč na nepřilnavé pánvi.", "Přidej gnocchi, rajčata a špenát a krátce promíchej.", "Stáhni z ohně a vmíchej pesto."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuřecí prsa' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'kuřecí prsa'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Gnocci' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'gnocchi'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Pesto bazalkové' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'bazalkové pesto')),
  2, 43
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Kuřecí wrap s avokádem', 'Plněná tortilla s kuřetem a zeleninou.', 20, 'ledový salát, rajče, červená cibule, limetka, sůl', NULL,
  '["Kuře nakrájej na nudličky, okořeň a opeč na nepřilnavé pánvi.", "Avokádo rozmačkej s limetkovou šťávou a solí.", "Tortillu potři avokádem, přidej salát, rajče, cibuli a maso.", "Zaroluj a rozkroj napůl."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuřecí prsa' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'kuřecí prsa'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tortilla celozrnná' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnná tortilla'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Avokádo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'avokádo')),
  1, 44
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Chilli con carne', 'Pikantní hovězí s fazolemi.', 45, 'cibule, česnek, rajčata v konzervě, chilli, kmín, sůl', NULL,
  '["Na oleji osmahni cibuli a česnek.", "Přidej maso a opeč ho, aby se rozpadlo na drobky.", "Přidej rajčata, uvařené nebo sterilované fazole, chilli a kmín.", "Duš zhruba 30 minut a ke konci osol."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Hovězí zadní' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'mleté hovězí'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Fazole' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'fazole'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Olivový / řepkový / slunečnicový olej' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'olej')),
  1, 45
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Kuřecí rizoto se zeleninou', 'Krémové rizoto se zeleninou.', 35, 'cibule, mrkev, cuketa, vývar, petržel, sůl, pepř', NULL,
  '["Kuře nakrájej na kostky a opeč na nepřilnavé pánvi, pak ho dej stranou.", "Na části másla osmahni cibuli, přidej rýži a krátce ji orestuj.", "Postupně přilévej horký vývar a míchej, dokud rýže nezměkne.", "Vmíchej maso, zeleninu a zbytek másla a posyp petrželí."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Kuřecí prsa' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'kuřecí prsa'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Rýže' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'rýže'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'máslo')),
  2, 46
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Zeleninové kari s tofu', 'Rostlinné kari s rýží.', 30, 'cuketa, paprika, cibule, kari pasta, zázvor, koriandr', NULL,
  '["Rýži uvař podle návodu.", "Tofu nakrájej na kostky a opeč ho na nepřilnavé pánvi.", "Přidej nakrájenou zeleninu, kari pastu a zázvor a chvíli duš s trochou vody.", "Vmíchej smetanu, prohřej a podávej s rýží a koriandrem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tofu' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'tofu'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Rýže' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'rýže'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Smetana na vaření 12%' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'smetana na vaření')),
  1, 47
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Rybí tacos s avokádem', 'Tortilly s pečenou rybou a zeleninou.', 25, 'červené zelí, limetka, koriandr, chilli, sůl', NULL,
  '["Rybu osol, okořeň chilli a opeč na nepřilnavé pánvi.", "Zelí nakrouhej nadrobno a zakápni limetkou.", "Avokádo nakrájej na plátky a tortilly ohřej na suché pánvi.", "Plň tortilly rybou, zelím a avokádem a posyp koriandrem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Treska' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'treska'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tortilla celozrnná' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnné tortilly'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Avokádo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'avokádo')),
  1, 48
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Večeře', 'Snídaně'], 'Zeleninová omeleta s parmazánem', 'Omeleta s parmazánem a zeleninou.', 15, 'paprika, cibule, špenát, sůl, pepř', NULL,
  '["Vejce rozšlehej s nastrouhaným parmazánem, osol a opepři.", "Zeleninu nakrájej a krátce ji orestuj na nepřilnavé pánvi.", "Zalij vejci a pod pokličkou nech na mírném ohni zatáhnout.", "Podávej s pečivem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Vejce' LIMIT 1), 'slot', 'Bílkoviny', 'share', 0.6667, 'label', 'vejce'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Parmezán / Grana Padano' LIMIT 1), 'slot', 'Bílkoviny', 'share', 0.3333, 'label', 'parmazán'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Celozrnné pečivo' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnné pečivo')),
  NULL, 49
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Večeře'], 'Řecký salát s cottage a fetou', 'Lehká večeře se zeleninou a sýrem.', 10, 'rajčata, okurka, paprika, červená cibule, oregano', NULL,
  '["Zeleninu nakrájej na kousky.", "Promíchej ji s oreganem.", "Přidej cottage a navrch rozdrob fetu.", "Podávej s pečivem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Cottage light' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'cottage light'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Celozrnné pečivo' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'celozrnné pečivo'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Feta / Balkánský sýr' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'feta')),
  2, 50
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Večeře'], 'Zapečené brambory s cottage', 'Brambory z trouby s bylinkovým cottage.', 40, 'česnek, pažitka, kmín, sůl, pepř, zeleninový salát', NULL,
  '["Brambory omyj, rozkroj napůl a peč je zhruba 30 minut na 200 °C.", "Cottage smíchej s prolisovaným česnekem a pažitkou.", "Upečené brambory potři máslem, osol a posyp kmínem.", "Podávej s cottage a salátem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Cottage' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'cottage'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Brambory' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'brambory'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Máslo' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'máslo')),
  1, 51
);--> statement-breakpoint
INSERT INTO "nutrition_recipe_library" (meal_types, title, intro, minutes, extras, tip, steps, ingredients, tuky_score, sort_order) VALUES (
  ARRAY['Oběd', 'Večeře'], 'Pečený batát plněný tuňákem', 'Batát z trouby s krémovou tuňákovou náplní.', 45, 'jarní cibulka, chilli, sůl, pepř', NULL,
  '["Batáty omyj, propíchej vidličkou a peč zhruba 40 minut na 200 °C doměkka.", "Tuňáka nech okapat a smíchej ho s lučinou a nakrájenou jarní cibulkou.", "Batát rozkroj podélně a naplň ho tuňákovou směsí.", "Dochuť chilli, solí a pepřem."]'::jsonb,
  jsonb_build_array(jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Tuňák ve vlastní šťávě' LIMIT 1), 'slot', 'Bílkoviny', 'share', 1, 'label', 'tuňák ve vlastní šťávě'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Batáty' LIMIT 1), 'slot', 'Sacharidy', 'share', 1, 'label', 'batáty'), jsonb_build_object('foodId', (SELECT id FROM nutrition_foods WHERE name = 'Lučina linie' LIMIT 1), 'slot', 'Tuky', 'share', 1, 'label', 'lučina')),
  2, 52
);
