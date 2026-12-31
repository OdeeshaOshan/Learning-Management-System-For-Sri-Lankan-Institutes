"use server";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin"
import { revalidatePath } from "next/cache";



export async function createClass(formData: FormData) {

    await requireRole("teacher");

    const class_name = String(formData.get("className") ?? "").trim();
    if (!class_name) return;

    const supabase = await createClient();
    const { error } = await supabase
    .from("classes")
    .insert({ class_name: class_name });

    if (error) throw new Error(error.message);

}




export async function addStudent(formData: FormData) {
  await requireRole("teacher");

  const name = String(formData.get("name") ?? "").trim();
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const classId = Number(formData.get("classId"));

  if (!name || !/^[a-z0-9._]+$/.test(username) || password.length < 8 || !classId) {
    throw new Error("Fill every field. Password needs 8 or more characters.");
  }

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: `${username}@odworks.example.com`,
    password,
    email_confirm: true,
  });
  if (error) throw new Error(error.message);
  const id = data.user.id;

  try {
    const profile = await admin.from("profiles").insert({ id, username, role: "student" });
    if (profile.error) throw profile.error;

    const student = await admin.from("users")
      .insert({ user_id: id, name }).select("student_id").single();
    if (student.error) throw student.error;

    const assigned = await admin.from("class_assignment")
      .insert({ class_id: classId, student_id: student.data.student_id });
    if (assigned.error) throw assigned.error;
  } catch (e) {
    // Undo a half-made account
    await admin.from("users").delete().eq("user_id", id);
    await admin.auth.admin.deleteUser(id);
    throw e;
  }

  revalidatePath("/teacher");
}



export async function addVideo(formData: FormData) {
  await requireRole("teacher");

  const classId = Number(formData.get("classId"));
  const month = String(formData.get("month") ?? "");
  const lessonName = String(formData.get("lessonName") ?? "").trim();
  const link = String(formData.get("link") ?? "").trim();

  const isYouTube = /^https:\/\/(www\.youtube\.com|youtu\.be)\//.test(link);
  if (!classId || !month || !lessonName || !isYouTube) {
    throw new Error("Fill every field with a valid YouTube link.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("class_videos")
    .insert({ class_id: classId, month, lesson_name: lessonName, link });
  if (error) throw new Error(error.message);

  revalidatePath("/teacher");
}