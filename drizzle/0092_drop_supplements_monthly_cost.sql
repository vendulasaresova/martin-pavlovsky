-- "Kolik za doplňky měsíčně utratíš?" asked on behalf of a business
-- relationship (selling supplements) that doesn't exist here — the
-- trainer doesn't sell supplements and has no use for the figure, so the
-- question is gone from both the client wizard and the admin anamnesis
-- form, and this column goes with it.
ALTER TABLE "client_anamnesis" DROP COLUMN IF EXISTS "supplements_monthly_cost_czk";
