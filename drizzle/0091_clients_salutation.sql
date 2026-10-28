-- Oslovení for the client-zone invite e-mail ("paní Nováková", "pane
-- Nováku"), confirmed by the admin before sending and passed to the invite
-- template as user metadata. Null = plain "Dobrý den,".
ALTER TABLE "clients" ADD COLUMN "salutation" text;
