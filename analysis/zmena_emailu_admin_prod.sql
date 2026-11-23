-- Změna přihlašovacího e-mailu do administrace (PRODUKCE, Supabase SQL Editor)
-- vendulasaresovazz@gmail.com → martinpavlovsky@email.cz
-- Heslo zůstává stejné. Všechno proběhne najednou, nebo vůbec.

BEGIN;

-- Pojistka: když už účet s novým e-mailem existuje (třeba jako klient),
-- skript se zastaví a nic nezmění.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = 'martinpavlovsky@email.cz') THEN
    RAISE EXCEPTION 'Účet s e-mailem martinpavlovsky@email.cz už existuje. Nic se nezměnilo.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = 'vendulasaresovazz@gmail.com') THEN
    RAISE EXCEPTION 'Účet vendulasaresovazz@gmail.com nebyl nalezen. Nic se nezměnilo.';
  END IF;
END $$;

-- Přihlašovací účet
UPDATE auth.users
SET email = 'martinpavlovsky@email.cz',
    email_confirmed_at = coalesce(email_confirmed_at, now()),
    updated_at = now()
WHERE lower(email) = 'vendulasaresovazz@gmail.com';

-- Identita pro přihlášení e-mailem
UPDATE auth.identities
SET identity_data = jsonb_set(identity_data, '{email}', '"martinpavlovsky@email.cz"'),
    updated_at = now()
WHERE provider = 'email'
  AND user_id = (SELECT id FROM auth.users WHERE email = 'martinpavlovsky@email.cz');

-- Záznam trenéra v aplikaci
UPDATE public.providers
SET email = 'martinpavlovsky@email.cz'
WHERE lower(email) = 'vendulasaresovazz@gmail.com';

COMMIT;

-- Kontrola: má vrátit jeden řádek, ve všech třech sloupcích nový e-mail.
SELECT u.email AS ucet,
       i.identity_data->>'email' AS identita,
       p.email AS trener
FROM auth.users u
JOIN auth.identities i ON i.user_id = u.id AND i.provider = 'email'
JOIN public.providers p ON p.auth_user_id = u.id
WHERE u.email = 'martinpavlovsky@email.cz';
