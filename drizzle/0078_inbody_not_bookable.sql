-- InBody měření is done by InBody Brno (a third party), not by Martin, so a
-- client must not be able to book it in Martin's calendar. A NULL duration
-- is what "not bookable" already means (getBookableServices filters on it,
-- both booking RPCs reject it): the same as the cyclic nutrition/training
-- plans. The row itself stays, since past assignments may reference it.
UPDATE public.service_types
SET duration_minutes = NULL
WHERE slug = 'inbody-mereni';
