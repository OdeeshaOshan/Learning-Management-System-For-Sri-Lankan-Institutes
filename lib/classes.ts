import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function getClasses() {
  await requireRole("teacher");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("classes")
    .select("class_id, class_name")
    .order("class_name");

  if (error) throw new Error(error.message);
  return data;
}