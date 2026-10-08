import { createClient } from "@/lib/supabase/server";

export type ClientNotification = {
  id: string;
  type: string;
  body: string | null;
  link: string | null;
  readAt: string | null;
  createdAt: string;
};

// RLS (client_notifications_select_client) already scopes this to the
// current client's own rows — no explicit clientId needed, same pattern as
// getClientNutritionPlanAssignmentId. Newest first, and never filtered down
// to just-unread: the whole point of this feed is that old ones stay
// visible (see clientNotifications' schema.ts comment).
export async function getMyNotifications(): Promise<ClientNotification[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_notifications")
    .select("id, type, body, link, readAt:read_at, createdAt:created_at")
    .order("created_at", { ascending: false })
    .returns<ClientNotification[]>();

  if (error) throw error;
  return data ?? [];
}
