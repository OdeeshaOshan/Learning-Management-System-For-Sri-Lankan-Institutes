"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type LoginResult = { message: string; attempt: number } | null;

export async function login(previous: LoginResult, formData: FormData): Promise<LoginResult> {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const attempt = (previous?.attempt ?? 0) + 1;

  const supabase = await createClient();

  // 1. Check the password
  const { data, error } = await supabase.auth.signInWithPassword({
    email: `${username}@odworks.example.com`,
    password,
  });
  if (error) return { message: "Incorrect username or password.", attempt };

  // 2. Find the role
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();
  if (profileError || !profile) {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) throw new Error(signOutError.message);
    return {
      message: "Your account profile is missing. Please contact an administrator.",
      attempt,
    };
  }

  // 3. Open the right page
  redirect(`/${profile.role}`);
}