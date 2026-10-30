-- Time ranges of cancelled bookings in the next p_days — the "Uvolnilo se
-- místo na poslední chvíli" dashboard card only offers a slot that freed up
-- because someone cancelled, not just any open slot (with plenty of free
-- availability that card would otherwise show permanently and stop meaning
-- anything). Clients can't read other clients' calendar_events under RLS,
-- so this SECURITY DEFINER function hands back nothing but starts_at /
-- ends_at — no client, service or note. The caller's own cancellations are
-- left out: offering someone the slot they just cancelled makes no sense.
-- Whether the time is still free (nobody rebooked it) is checked by the
-- caller against get_public_available_slots.
CREATE OR REPLACE FUNCTION public.get_freed_slots(p_days int DEFAULT 3)
RETURNS TABLE(starts_at timestamptz, ends_at timestamptz)
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  SELECT ce.starts_at, ce.ends_at
  FROM public.calendar_events ce
  WHERE ce.provider_id = (SELECT id FROM public.providers ORDER BY created_at LIMIT 1)
    AND ce.status = 'cancelled'
    AND ce.starts_at > now()
    AND ce.starts_at < now() + (p_days || ' days')::interval
    AND ce.client_id IS DISTINCT FROM (
      SELECT c.id FROM public.clients c WHERE c.auth_user_id = auth.uid()
    );
$$;

REVOKE ALL ON FUNCTION public.get_freed_slots(int) FROM public;
GRANT EXECUTE ON FUNCTION public.get_freed_slots(int) TO authenticated;
