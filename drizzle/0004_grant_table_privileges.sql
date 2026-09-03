-- Custom SQL migration file, put your code below! --

-- Base table-level grants for anon/authenticated/service_role — the same
-- ones a hosted Supabase project's dashboard sets up automatically when a
-- table is created there. A local `supabase start` database created via a
-- raw drizzle-kit connection doesn't get these for free, which surfaces as
-- "permission denied" (a GRANT problem, checked before RLS even runs) even
-- though the RLS policies themselves are correct. Row-level access is still
-- fully governed by RLS (see 0002/0003) — this only grants "can touch the
-- table at all".
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON ROUTINES TO anon, authenticated, service_role;
