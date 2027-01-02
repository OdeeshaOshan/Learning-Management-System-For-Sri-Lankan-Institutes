"use server";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type PasswordResult = { ok: boolean; message: string } | null;

export async function changePassword(_previous: PasswordResult, formData: FormData): Promise<PasswordResult> {
  const user = await requireRole("student");
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (next.length < 8) return { ok: false, message: "Use at least 8 characters for the new password." };
  if (next !== confirm) return { ok: false, message: "The new passwords don’t match." };
  if (next === current) return { ok: false, message: "Choose a password you aren’t using now." };

  const supabase = await createClient();

  // Check the current password, so someone at an unlocked phone can't change it
  const check = await supabase.auth.signInWithPassword({ email: user.email!, password: current });
  if (check.error) return { ok: false, message: "Your current password is wrong, or there were too many tries." };

  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) return { ok: false, message: error.message };

  await supabase.auth.signOut({ scope: "others" }); // log out other devices
  return { ok: true, message: "Password changed." };
}