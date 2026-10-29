-- Vstupní konzultace a kontrolní konzultace se slučují do jedné služby
-- "Konzultace" (Martinovo rozhodnutí, 2026-10) — obě stály stejně blízko
-- sebe a lišily se hlavně obsahem první schůzky, ne cenou/produktem.
-- kontrolni-konzultace přežívá (má na sobě navázané balíčky, service_packages),
-- jen se přejmenovává; vstupni-konzultace se ruší a jediná existující
-- rezervace se přeřadí.
UPDATE "client_service_assignments"
SET "service_type_id" = (SELECT "id" FROM "service_types" WHERE "slug" = 'kontrolni-konzultace')
WHERE "service_type_id" = (SELECT "id" FROM "service_types" WHERE "slug" = 'vstupni-konzultace');
--> statement-breakpoint
UPDATE "calendar_events"
SET "service_type_id" = (SELECT "id" FROM "service_types" WHERE "slug" = 'kontrolni-konzultace')
WHERE "service_type_id" = (SELECT "id" FROM "service_types" WHERE "slug" = 'vstupni-konzultace');
--> statement-breakpoint
DELETE FROM "service_types" WHERE "slug" = 'vstupni-konzultace';
--> statement-breakpoint
UPDATE "service_types" SET "name" = 'Konzultace' WHERE "slug" = 'kontrolni-konzultace';
