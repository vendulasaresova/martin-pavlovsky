CREATE POLICY "events_update_client" ON "calendar_events" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (client_id = current_client_id()) WITH CHECK (client_id = current_client_id());
