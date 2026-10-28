-- "Hotovo" on the dashboard's "Vstupní dotazník odeslán" attention item —
-- compared against submitted_by_client_at (not just checked for null), so
-- a later resubmission reappears instead of staying dismissed forever.
ALTER TABLE "client_anamnesis" ADD COLUMN "intake_acknowledged_at" timestamp with time zone;
