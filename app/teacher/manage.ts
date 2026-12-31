"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const text = (f: FormData, key: string) => String(f.get(key) ?? "").trim();

function positiveInteger(value: string, label: string) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new Error(`Choose a valid ${label}.`);
  }
  return parsed;
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

async function getStudentId(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
) {
  if (!isUuid(userId)) throw new Error("Choose a valid student.");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  if (profileError) throw new Error(profileError.message);
  if (profile?.role !== "student") throw new Error("Choose a student account.");

  const { data: student, error: studentError } = await supabase
    .from("users")
    .select("student_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (studentError) throw new Error(studentError.message);
  if (!student) throw new Error("The student account record was not found.");

  return student.student_id;
}

export async function updateClass(f: FormData) {
  await requireRole("teacher");
  const classId = positiveInteger(text(f, "classId"), "class");
  const className = text(f, "className");
  if (!className) throw new Error("Enter a class name.");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("classes")
    .update({ class_name: className })
    .eq("class_id", classId)
    .select("class_id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("The selected class was not found.");

  revalidatePath("/teacher");
}

export async function deleteClass(f: FormData) {
  await requireRole("teacher");
  const classId = positiveInteger(text(f, "classId"), "class");
  if (text(f, "confirmation") !== "delete") {
    throw new Error("Confirm the class deletion before continuing.");
  }

  const supabase = await createClient();
  const { data: classRow, error: classError } = await supabase
    .from("classes")
    .select("class_id")
    .eq("class_id", classId)
    .maybeSingle();
  if (classError) throw new Error(classError.message);
  if (!classRow) throw new Error("The selected class was not found.");

  const [assignments, videos] = await Promise.all([
    supabase.from("class_assignment")
      .select("id", { count: "exact", head: true })
      .eq("class_id", classId),
    supabase.from("class_videos")
      .select("id", { count: "exact", head: true })
      .eq("class_id", classId),
  ]);
  if (assignments.error) throw new Error(assignments.error.message);
  if (videos.error) throw new Error(videos.error.message);
  if (assignments.count === null || videos.count === null) {
    throw new Error("Could not verify whether the class is empty.");
  }
  if (assignments.count > 0) {
    throw new Error("Remove all student enrollments before deleting this class.");
  }
  if (videos.count > 0) {
    throw new Error("Remove all lesson videos before deleting this class.");
  }

  const { data, error } = await supabase
    .from("classes")
    .delete()
    .eq("class_id", classId)
    .select("class_id")
    .maybeSingle();
  if (error?.code === "23503") {
    throw new Error("The class still has students or lesson videos.");
  }
  if (error) throw new Error(error.message);
  if (!data) throw new Error("The selected class was not found.");

  revalidatePath("/teacher");
}

export async function addEnrollment(f: FormData) {
  await requireRole("teacher");
  const userId = text(f, "userId");
  const classId = positiveInteger(text(f, "classId"), "class");
  const supabase = await createClient();
  const studentId = await getStudentId(supabase, userId);

  const { data: classRow, error: classError } = await supabase
    .from("classes")
    .select("class_id")
    .eq("class_id", classId)
    .maybeSingle();
  if (classError) throw new Error(classError.message);
  if (!classRow) throw new Error("The selected class was not found.");

  const { data: existing, error: existingError } = await supabase
    .from("class_assignment")
    .select("id")
    .eq("student_id", studentId)
    .eq("class_id", classId)
    .limit(1)
    .maybeSingle();
  if (existingError) throw new Error(existingError.message);
  if (existing) throw new Error("This student is already enrolled in that class.");

  const { error: insertError } = await supabase
    .from("class_assignment")
    .insert({ student_id: studentId, class_id: classId });
  if (insertError?.code === "23505") {
    throw new Error("This student is already enrolled in that class.");
  }
  if (insertError) throw new Error(insertError.message);

  revalidatePath("/teacher");
}

export async function removeEnrollment(f: FormData) {
  await requireRole("teacher");
  const userId = text(f, "userId");
  const assignmentId = positiveInteger(text(f, "assignmentId"), "enrollment");
  const supabase = await createClient();
  const studentId = await getStudentId(supabase, userId);

  const { data, error } = await supabase
    .from("class_assignment")
    .delete()
    .eq("id", assignmentId)
    .eq("student_id", studentId)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("That class enrollment was not found.");

  revalidatePath("/teacher");
}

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
  if (!isUuid(userId)) throw new Error("Choose a valid student.");
  const admin = createAdminClient();
  const { data, error } = await admin.from("profiles")
    .select("role").eq("id", userId).single();
  if (error) throw new Error(error.message);
  if (data?.role !== "student") throw new Error("Not a student.");
  return admin;
}

export async function updateStudent(f: FormData) {
  await requireRole("teacher");
  const userId = text(f, "userId");
  const admin = await findStudent(userId);
  const name = text(f, "name");
  const password = String(f.get("password") ?? "");
  const assignmentId = positiveInteger(text(f, "assignmentId"), "enrollment");
  const classId = positiveInteger(text(f, "classId"), "class");
  if (!name || (password && password.length < 8)) {
    throw new Error("Enter a name. A new password needs 8 or more characters.");
  }

  const student = await admin.from("users")
    .select("student_id").eq("user_id", userId).single();
  if (student.error) throw new Error(student.error.message);

  const classRow = await admin.from("classes")
    .select("class_id").eq("class_id", classId).maybeSingle();
  if (classRow.error) throw new Error(classRow.error.message);
  if (!classRow.data) throw new Error("The selected class was not found.");

  const duplicate = await admin.from("class_assignment")
    .select("id")
    .eq("student_id", student.data.student_id)
    .eq("class_id", classId)
    .neq("id", assignmentId)
    .limit(1)
    .maybeSingle();
  if (duplicate.error) throw new Error(duplicate.error.message);
  if (duplicate.data) throw new Error("This student is already enrolled in that class.");

  const moved = await admin.from("class_assignment")
    .update({ class_id: classId })
    .eq("id", assignmentId)
    .eq("student_id", student.data.student_id);
  if (moved.error) throw new Error(moved.error.message);

  const updated = await admin.from("users")
    .update({ name }).eq("user_id", userId);
  if (updated.error) throw new Error(updated.error.message);

  if (password) {
    const { error } = await admin.auth.admin.updateUserById(userId, { password });
    if (error) throw new Error(error.message);
  }
  revalidatePath("/teacher");
}

export async function deleteStudent(f: FormData) {
  await requireRole("teacher");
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