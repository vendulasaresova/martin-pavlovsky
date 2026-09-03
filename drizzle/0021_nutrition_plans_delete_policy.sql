CREATE POLICY "nutrition_plans_delete_provider" ON "nutrition_plans" AS PERMISSIVE FOR DELETE TO "authenticated" USING (assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      ));