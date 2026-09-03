CREATE POLICY "lecture_registrations_insert_provider" ON "lecture_registrations" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (lecture_id in (
        select id from lectures
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));--> statement-breakpoint
CREATE POLICY "lecture_registrations_delete_provider" ON "lecture_registrations" AS PERMISSIVE FOR DELETE TO "authenticated" USING (lecture_id in (
        select id from lectures
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));