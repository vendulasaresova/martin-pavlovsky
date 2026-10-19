-- Custom SQL migration file, put your code below! --

-- Lets a client update their OWN row for the first time (previously only a
-- provider could touch a clients row at all — see clients_update_provider).
-- Row-level only: RLS can't restrict this to specific columns, so the app
-- layer (updateMyProfile, src/app/client/actions.ts) is the real boundary —
-- it only ever writes name/phone/avatar_url, never provider_id/email/notes,
-- same "RLS grants the row, the app scopes the columns" pattern as
-- updateMyTrainingScheduleNote/updateMyClientPortionNote.
create policy "clients_update_own" on public.clients
  for update to authenticated
  using (auth_user_id = auth.uid())
  with check (auth_user_id = auth.uid());

-- Second Storage bucket in the app (see 0033_lecture_photos_storage.sql for
-- the first) — client profile photos. Public bucket, same reasoning as
-- lecture-photos: GETs bypass storage.objects RLS entirely, so only
-- INSERT/DELETE policies are needed below.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'client-avatars',
  'client-avatars',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

-- Unlike lecture-photos (every provider can write any lecture's photo —
-- there's only one "side" writing), a client's own avatar has to stay
-- scoped to *that* client, not every client — so uploadMyAvatar
-- (src/app/client/actions.ts) always keys an object as "<clientId>/<uuid>.<ext>"
-- and these policies check that prefix matches the caller's own client id,
-- not just that *some* client is authenticated.
create policy "client_avatars_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'client-avatars'
    and name like (select id::text from public.clients where auth_user_id = auth.uid()) || '/%'
  );

-- No UPDATE policy: replacing a photo uploads a new object under a fresh
-- key and best-effort-deletes the old one, never overwrites in place (same
-- convention as lecture-photos).
create policy "client_avatars_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'client-avatars'
    and name like (select id::text from public.clients where auth_user_id = auth.uid()) || '/%'
  );
