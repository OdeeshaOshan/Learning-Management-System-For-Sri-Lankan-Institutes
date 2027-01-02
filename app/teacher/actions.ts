"use server";

import { readDetails } from "@/lib/student-details";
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
  const studentCode = String(formData.get("studentCode") ?? "").trim().toUpperCase();
  const classIds = formData.getAll("classId").map(Number);

  if (
    !name ||
    !/^[a-z0-9._]+$/.test(username) ||
    password.length < 8 ||
    classIds.length === 0 ||
    !classIds.every((classId) => Number.isSafeInteger(classId) && classId > 0) ||
    new Set(classIds).size !== classIds.length
  ) {
    throw new Error("Enter a name and username, choose at least one class, and use a password of at least 8 characters.");
  }
  if (phone && !/^\+?[0-9\s().-]{5,32}$/.test(phone)) {
    throw new Error("Enter a valid phone number or leave it blank.");
  }
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    throw new Error("Enter a valid contact email or leave it blank.");
  }
  if (!/^[A-Z0-9/_-]{1,20}$/.test(studentCode)) {
    throw new Error("Enter a student ID using letters, numbers, -, _ or / (up to 20 characters).");
  }
  const details = readDetails(formData);
  if (formData.get("consent") !== "yes") {
    throw new Error("Confirm the student or guardian agreed to the terms.");
  }

  const admin = createAdminClient();
  const { data: existingStudentCode, error: studentCodeError } = await admin
    .from("users")
    .select("student_id")
    .eq("student_code", studentCode)
    .maybeSingle();
  if (studentCodeError) throw new Error(studentCodeError.message);
  if (existingStudentCode) throw new Error("That student ID is already used.");

  const { data: foundClasses, error: classError } = await admin
    .from("classes").select("class_id").in("class_id", classIds);
  if (classError) throw new Error(classError.message);
  if (foundClasses.length !== classIds.length) {
    throw new Error("A selected class was not found.");
  }

  const { data, error } = await admin.auth.admin.createUser({
    email: `${username}@odworks.example.com`,
    password,
    email_confirm: true,
  });
  if (error?.code === "email_exists") {
    throw new Error("That username is already taken. Choose another.");
  }
  if (error) throw new Error(error.message);
  const id = data.user.id;

  try {
    const profile = await admin.from("profiles").insert({ id, username, role: "student" });
    if (profile.error) throw profile.error;

    const student = await admin.from("users")
      .insert({
        user_id: id,
        name,
        student_code: studentCode,
        ...details,
        terms_accepted_at: new Date().toISOString(),
      })
      .select("student_id").single();
    if (student.error?.code === "23505") throw new Error("That student ID or NIC is already used.");
    if (student.error) throw student.error;

    const assigned = await admin.from("class_assignment")
      .insert(classIds.map((class_id) => ({ class_id, student_id: student.data.student_id })));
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