-- Custom SQL migration file, put your code below! --

-- First Storage bucket in the app — photos for lectures/workshops
-- (lectures.image_url, see 0032 migration). Public bucket: GETs are served
-- straight through /storage/v1/object/public/lecture-photos/... and bypass
-- storage.objects RLS entirely, so no SELECT policy is needed below — RLS
-- here only governs writes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'lecture-photos',
  'lecture-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

-- "provider" isn't a distinct Postgres role in this app — both provider and
-- client sessions are plain `authenticated`, the split is which table
-- auth_user_id resolves against — so these check the providers table
-- directly, same subquery shape as every provider_id policy in schema.ts.
create policy "lecture_photos_insert_provider" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'lecture-photos'
    and exists (select 1 from public.providers where auth_user_id = auth.uid())
  );

-- No UPDATE policy: replacing a photo uploads a new object under a fresh
-- key and deletes the old one, never overwrites in place (see
-- createLecture/updateLecture, src/app/admin/lectures/actions.ts).
create policy "lecture_photos_delete_provider" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'lecture-photos'
    and exists (select 1 from public.providers where auth_user_id = auth.uid())
  );