-- InBody printouts (PDF or photo) attached to a measurement. Health data,
-- so unlike client-avatars/lecture-photos this bucket is PRIVATE: no public
-- URLs, every read goes through a signed URL created for a caller who
-- passes the SELECT policy below (see src/app/inbody-report/[id]/route.ts).
ALTER TABLE "client_inbody_measurements" ADD COLUMN "report_path" text;--> statement-breakpoint

create policy "client_inbody_measurements_update_provider" on public.client_inbody_measurements
  for update to authenticated
  using (client_id in (
    select id from public.clients where provider_id in (select id from public.providers where auth_user_id = auth.uid())
  ))
  with check (client_id in (
    select id from public.clients where provider_id in (select id from public.providers where auth_user_id = auth.uid())
  ));--> statement-breakpoint

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'inbody-reports',
  'inbody-reports',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
on conflict (id) do nothing;--> statement-breakpoint

-- Objects are keyed "<clientId>/<uuid>.<ext>". The provider may touch any
-- of their own clients' folders; a client only their own folder.
create policy "inbody_reports_select" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'inbody-reports'
    and (
      (storage.foldername(name))[1] = public.current_client_id()::text
      or (storage.foldername(name))[1] in (
        select id::text from public.clients
        where provider_id in (select id from public.providers where auth_user_id = auth.uid())
      )
    )
  );--> statement-breakpoint

create policy "inbody_reports_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'inbody-reports'
    and (
      (storage.foldername(name))[1] = public.current_client_id()::text
      or (storage.foldername(name))[1] in (
        select id::text from public.clients
        where provider_id in (select id from public.providers where auth_user_id = auth.uid())
      )
    )
  );--> statement-breakpoint

create policy "inbody_reports_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'inbody-reports'
    and (
      (storage.foldername(name))[1] = public.current_client_id()::text
      or (storage.foldername(name))[1] in (
        select id::text from public.clients
        where provider_id in (select id from public.providers where auth_user_id = auth.uid())
      )
    )
  );
