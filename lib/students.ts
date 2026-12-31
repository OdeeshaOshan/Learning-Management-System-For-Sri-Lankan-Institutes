import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type Row = {
  id: number;
  classes: { class_name: string };
  users: { name: string; profiles: { username: string } };
};

export async function getStudents() {
  await requireRole("teacher");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("class_assignment")
    .select("id, classes(class_name), users(name, profiles(username))");

  if (error) throw new Error(error.message);
  return data as unknown as Row[];
}