-- "Analýza doplňků stravy" is retired — not offered after all. No
-- client_service_assignments or calendar_events ever referenced it (checked
-- before writing this), so a plain delete is safe; nothing to reassign or
-- leave a dangling reference behind, unlike the inbody-mereni carve-out
-- (0078), which kept its row because past assignments did reference it.
DELETE FROM public.service_types WHERE slug = 'analyza-doplnku-stravy';
