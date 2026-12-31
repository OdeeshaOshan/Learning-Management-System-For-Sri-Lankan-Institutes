"use server";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin"
import { revalidatePath } from "next/cache";



export async function createClass(formData: FormData) {

    await requireRole("teacher");

    const class_name = String(formData.get("className") ?? "").trim();
    if (!class_name) throw new Error("Enter a class name.");

    const supabase = await createClient();
    const { error } = await supabase
    .from("classes")
    .insert({ class_name: class_name });

    if (error) throw new Error(error.message);

    revalidatePath("/teacher");
}




export async function addStudent(formData: FormData) {
  await requireRole("teacher");

  const name = String(formData.get("name") ?? "").trim();
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const classId = Number(formData.get("classId"));

  if (
    !name ||
    !/^[a-z0-9._]+$/.test(username) ||
    password.length < 8 ||
    !Number.isSafeInteger(classId) ||
    classId < 1
  ) {
    throw new Error("Enter a name and username, choose a class, and use a password of at least 8 characters.");
  }
  if (phone && !/^\+?[0-9\s().-]{5,32}$/.test(phone)) {
    throw new Error("Enter a valid phone number or leave it blank.");
  }
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    throw new Error("Enter a valid contact email or leave it blank.");
  }

  const admin = createAdminClient();
  const { data: classRow, error: classError } = await admin
    .from("classes")
    .select("class_id")
    .eq("class_id", classId)
    .maybeSingle();
  if (classError) throw new Error(classError.message);
  if (!classRow) throw new Error("The selected class was not found.");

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
      .insert({ user_id: id, name, phone: phone || null, email: email || null })
      .select("student_id").single();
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
  const month = String(formData.get("month") ?? "").trim();
  const lessonName = String(formData.get("lessonName") ?? "").trim();
  const link = String(formData.get("link") ?? "").trim();
  const allow_paid = formData.get("allow_paid") === "true";
  const allow_late = formData.get("allow_late") === "true";
  const allow_unpaid = formData.get("allow_unpaid") === "true";
  const allow_free_card = formData.get("allow_free_card") === "true";

  const isYouTube = /^https:\/\/(www\.youtube\.com|youtu\.be)\//.test(link);
  if (
    !Number.isSafeInteger(classId) ||
    classId < 1 ||
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
    !lessonName ||
    !isYouTube
  ) {
    throw new Error("Choose a class and month, enter a lesson name, and provide a valid YouTube link.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("class_videos")
    .insert({
      class_id: classId,
      month,
      lesson_name: lessonName,
      link,
      allow_paid,
      allow_late,
      allow_unpaid,
      allow_free_card,
    });
  if (error) throw new Error(error.message);

  revalidatePath("/teacher");
  revalidatePath("/student");
}