import type { SupabaseClient } from "@supabase/supabase-js";

// Shared between admin actions (new plan, new měření — the provider's own
// session) and the client's own actions (submitting the intake dotazník —
// the client's own session): same insert shape either way, RLS just
// permits a different caller depending on which of those it is (see
// clientNotifications' policies in schema.ts). Best-effort — a failed
// insert here shouldn't block or roll back the action that triggered it,
// so callers don't need to check the result.
export type ClientNotificationType =
  | "intake_completed"
  | "nutrition_plan_assigned"
  | "training_plan_assigned"
  | "measurement_added"
  | "inbody_measurement_added";

export function insertClientNotification(
  supabase: SupabaseClient,
  clientId: string,
  type: ClientNotificationType,
  options?: { body?: string; link?: string }
) {
  return supabase.from("client_notifications").insert({
    client_id: clientId,
    type,
    body: options?.body ?? null,
    link: options?.link ?? null,
  });
}
