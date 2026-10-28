-- Optional detail alongside "Jak spíš?" when the answer is "Dobře" or
-- "Špatně" — e.g. trouble falling asleep, waking up at night. Nothing to
-- add for "Výborně", so the wizard only shows this field for the other two.
ALTER TABLE "client_anamnesis" ADD COLUMN "sleep_issues" text;
