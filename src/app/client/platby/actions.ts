"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

// Starts a payment attempt for one of the client's own assignments —
// create_client_payment() (0026 migration) re-validates ownership and
// snapshots the price server-side, same split between "client requests" and
// "server executes" as createClientBooking(). Once a real Stripe account
// exists, this is where a real Checkout Session gets created instead, and
// the returned id becomes the session id to redirect to rather than a
// payment row to show in the mock checkout drawer.
export async function startPayment(assignmentId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("create_client_payment", {
    p_assignment_id: assignmentId,
  });

  if (error) {
    return {
      ok: false as const,
      error: "Platbu se nepodařilo založit. Zkus to prosím znovu.",
    };
  }

  return { ok: true as const, paymentId: data as string };
}

// Simulates a successful Stripe payment (no real account yet — see
// confirm_mock_payment() in the 0026 migration for what this replaces once
// one exists: a webhook handler verifying Stripe's signature instead of the
// client calling this directly).
export async function confirmMockPayment(paymentId: string) {
  const supabase = await createClient();

  const { error } = await supabase.rpc("confirm_mock_payment", {
    p_payment_id: paymentId,
  });

  if (error) {
    return {
      ok: false as const,
      error: "Platbu se nepodařilo potvrdit. Zkus to prosím znovu.",
    };
  }

  revalidatePath("/client/platby");
  // paid_at also gates the Výživa/Trénink nav tabs, computed in the client
  // layout — bust its cache so a newly unlocked tab shows up without a hard
  // reload (same reasoning as toggleAssignmentPaid in admin/clients/actions.ts).
  revalidatePath("/client", "layout");
  revalidatePath("/admin", "layout");
  return { ok: true as const };
}
