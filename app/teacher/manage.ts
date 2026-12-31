"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const text = (f: FormData, key: string) => String(f.get(key) ?? "").trim();

export async function updateVideo(f: FormData) {
  await requireRole("teacher");
  const lesson_name = text(f, "lessonName");
  const month = text(f, "month");
  const link = text(f, "link");
  if (!lesson_name || !month || !/^https:\/\/(www\.youtube\.com|youtu\.be)\//.test(link)) {
    throw new Error("Check the video details.");
  }
  const supabase = await createClient();
  const { error } = await supabase.from("class_videos")
    .update({ lesson_name, month, link }).eq("id", Number(f.get("id")));
  if (error) throw new Error(error.message);
  revalidatePath("/teacher");
}

export async function deleteVideo(f: FormData) {
  await requireRole("teacher");
  const supabase = await createClient();
  const { error } = await supabase.from("class_videos")
    .delete().eq("id", Number(f.get("id")));
  if (error) throw new Error(error.message);
  revalidatePath("/teacher");
}

// Stops a teacher changing an admin or another teacher
async function findStudent(userId: string) {
  await requireRole("teacher");
  const admin = createAdminClient();
  const { data } = await admin.from("profiles")
    .select("role").eq("id", userId).single();
  if (data?.role !== "student") throw new Error("Not a student.");
  return admin;
}

export async function updateStudent(f: FormData) {
  const userId = text(f, "userId");
  const admin = await findStudent(userId);
  const name = text(f, "name");
  const password = String(f.get("password") ?? "");
  if (!name || (password && password.length < 8)) {
    throw new Error("Enter a name. A new password needs 8 or more characters.");
  }

  const student = await admin.from("users")
    .update({ name }).eq("user_id", userId).select("student_id").single();
  if (student.error) throw new Error(student.error.message);

  const moved = await admin.from("class_assignment")
    .update({ class_id: Number(f.get("classId")) })
    .eq("id", Number(f.get("assignmentId")))
    .eq("student_id", student.data.student_id);
  if (moved.error) throw new Error(moved.error.message);

  if (password) {
    const { error } = await admin.auth.admin.updateUserById(userId, { password });
    if (error) throw new Error(error.message);
  }
  revalidatePath("/teacher");
}

export async function deleteStudent(f: FormData) {
  const userId = text(f, "userId");
  const admin = await findStudent(userId);
  const student = await admin.from("users")
    .select("student_id").eq("user_id", userId).single();
  if (student.error) throw new Error(student.error.message);

  const a = await admin.from("class_assignment")
    .delete().eq("student_id", student.data.student_id);
  if (a.error) throw new Error(a.error.message);
  const u = await admin.from("users").delete().eq("user_id", userId);
  if (u.error) throw new Error(u.error.message);
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw new Error(error.message);
  revalidatePath("/teacher");
}