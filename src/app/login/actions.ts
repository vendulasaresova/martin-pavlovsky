"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export async function login(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    redirect(`/login?error=${encodeURIComponent("Nesprávný e-mail nebo heslo.")}`);
  }

  const { data: provider } = await supabase
    .from("providers")
    .select("id")
    .eq("auth_user_id", data.user.id)
    .maybeSingle();

  if (provider) redirect("/admin");

  const { data: client } = await supabase
    .from("clients")
    .select("id")
    .eq("auth_user_id", data.user.id)
    .maybeSingle();

  if (client) redirect("/client");

  redirect(
    `/login?error=${encodeURIComponent("Účet zatím není napojený na žádnou roli.")}`
  );
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
