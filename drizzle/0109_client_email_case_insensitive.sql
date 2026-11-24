-- One client per e-mail, whatever the capitals. Until now clients.email was
-- matched as exact text, so "Jana@gmail.com" and "jana@gmail.com" were two
-- clients: a repeat order typed with different capitals (a phone's
-- auto-capitalised first letter) created a second client with no account,
-- and claim_client_account() failed outright for an e-mail stored with
-- capitals (auth.email() is always lower case).
--
-- Fixed on the column itself instead of in each function: a case-insensitive
-- collation makes every `email = …` comparison ignore case, in all five
-- functions that look a client up by e-mail (create_public_booking,
-- create_public_order, redeem_gift_voucher, register_for_lecture,
-- claim_client_account) and in the app's own .eq("email", …) queries, with
-- none of them rewritten. The unique constraint then also ignores case.
-- A trigger keeps the stored value tidy (lower case, no spaces).
--
-- Stops with a list if e-mails differing only in case/spaces already exist:
-- those clients have to be merged by hand first.
DO $$
DECLARE
  v_dupes text;
BEGIN
  SELECT string_agg(e, ', ') INTO v_dupes
  FROM (
    SELECT lower(btrim(email)) AS e
    FROM public.clients
    GROUP BY 1
    HAVING count(*) > 1
  ) d;

  IF v_dupes IS NOT NULL THEN
    RAISE EXCEPTION 'clients share an e-mail apart from case/spaces, merge them first: %', v_dupes;
  END IF;
END;
$$;--> statement-breakpoint

CREATE COLLATION IF NOT EXISTS public.case_insensitive (
  provider = icu,
  locale = 'und-u-ks-level2',
  deterministic = false
);--> statement-breakpoint

-- Off while the column is rebuilt (a trigger on it blocks ALTER TYPE);
-- recreated at the end, so this file can safely run twice.
DROP TRIGGER IF EXISTS clients_normalize_email ON public.clients;--> statement-breakpoint

UPDATE public.clients
SET email = lower(btrim(email))
WHERE email <> lower(btrim(email));--> statement-breakpoint

-- Rebuilds clients_email_unique on the new collation.
ALTER TABLE public.clients
  ALTER COLUMN email TYPE text COLLATE public.case_insensitive;--> statement-breakpoint

CREATE OR REPLACE FUNCTION public.normalize_client_email()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.email := lower(btrim(NEW.email));
  RETURN NEW;
END;
$$;--> statement-breakpoint

CREATE TRIGGER clients_normalize_email
  BEFORE INSERT OR UPDATE OF email ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.normalize_client_email();
