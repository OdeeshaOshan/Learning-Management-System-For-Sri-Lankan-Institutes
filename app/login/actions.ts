"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function login(formData: FormData) {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();

  // 1. Check the password
  const { data, error } = await supabase.auth.signInWithPassword({
    email: `${username}@odworks.example.com`,
    password,
  });
  if (error) redirect("/login?error=1");

  // 2. Find the role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();
  if (!profile) redirect("/login?error=1");

  // 3. Open the right page
  redirect(`/${profile.role}`);
}