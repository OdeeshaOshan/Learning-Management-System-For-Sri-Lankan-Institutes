"use server";

import { revalidatePath } from "next/cache";
import { readDetails } from "@/lib/student-details";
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

  const [assignments, videos, marks] = await Promise.all([
    supabase.from("class_assignment")
      .select("id", { count: "exact", head: true })
      .eq("class_id", classId),
    supabase.from("class_videos")
      .select("id", { count: "exact", head: true })
      .eq("class_id", classId),
    supabase.from("student_marks")
      .select("id", { count: "exact", head: true })
      .eq("class_id", classId),
  ]);
  if (assignments.error) throw new Error(assignments.error.message);
  if (videos.error) throw new Error(videos.error.message);
  if (marks.error) throw new Error(marks.error.message);
  if (assignments.count === null || videos.count === null || marks.count === null) {
    throw new Error("Could not verify whether the class is empty.");
  }
  if (assignments.count > 0) {
    throw new Error("Remove all student enrollments before deleting this class.");
  }
  if (videos.count > 0) {
    throw new Error("Remove all lesson videos before deleting this class.");
  }
  if (marks.count > 0) {
    throw new Error("Remove all student marks before deleting this class.");
  }

  const { data, error } = await supabase
    .from("classes")
    .delete()
    .eq("class_id", classId)
    .select("class_id")
    .maybeSingle();
  if (error?.code === "23503") {
    throw new Error("The class still has students, lesson videos, or marks.");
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

export async function saveMonthlyPayment(f: FormData) {
  await requireRole("teacher");
  const assignmentId = positiveInteger(text(f, "assignmentId"), "enrollment");
  const month = text(f, "month");
  const status = text(f, "status");
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new Error("Choose a valid month.");
  }
  if (status !== "paid" && status !== "late" && status !== "unpaid") {
    throw new Error("Choose paid, late, or unpaid.");
  }

  const supabase = await createClient();
  const { data: assignment, error: assignmentError } = await supabase
    .from("class_assignment")
    .select("id")
    .eq("id", assignmentId)
    .maybeSingle();
  if (assignmentError) throw new Error(assignmentError.message);
  if (!assignment) throw new Error("The selected class enrollment was not found.");

  const { error } = await supabase
    .from("enrollment_payments")
    .upsert(
      { assignment_id: assignmentId, month, status },
      { onConflict: "assignment_id,month" },
    );
  if (error) throw new Error(error.message);

  revalidatePath("/teacher");
  revalidatePath("/student");
}

export async function setEnrollmentFreeCard(f: FormData) {
  await requireRole("teacher");
  const assignmentId = positiveInteger(text(f, "assignmentId"), "enrollment");
  const value = text(f, "isFreeCard");
  if (value !== "true" && value !== "false") {
    throw new Error("Choose whether the enrollment has a free card.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("class_assignment")
    .update({ is_free_card: value === "true" })
    .eq("id", assignmentId)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("The selected class enrollment was not found.");

  revalidatePath("/teacher");
  revalidatePath("/student");
}

function assessmentType(value: string): "paper" | "exam" {
  if (value !== "paper" && value !== "exam") {
    throw new Error("Choose Paper or Exam.");
  }
  return value;
}

function markScore(value: string) {
  const score = Number(value);
  if (!value || !Number.isInteger(score) || score < 0 || score > 100) {
    throw new Error("Enter a whole-number mark from 0 to 100.");
  }
  return score;
}

function assessmentName(value: string) {
  const name = value.trim();
  if (!name) throw new Error("Enter an assessment name.");
  return name;
}

export async function addMark(f: FormData) {
  await requireRole("teacher");
  const assignmentId = positiveInteger(text(f, "assignmentId"), "enrollment");
  const type = assessmentType(text(f, "assessmentType"));
  const name = assessmentName(text(f, "assessmentName"));
  const score = markScore(text(f, "score"));
  const supabase = await createClient();

  const { data: assignment, error: assignmentError } = await supabase
    .from("class_assignment")
    .select("student_id, class_id")
    .eq("id", assignmentId)
    .maybeSingle();
  if (assignmentError) throw new Error(assignmentError.message);
  if (!assignment) throw new Error("The selected class enrollment was not found.");

  const { data: student, error: studentError } = await supabase
    .from("users")
    .select("user_id")
    .eq("student_id", assignment.student_id)
    .maybeSingle();
  if (studentError) throw new Error(studentError.message);
  if (!student?.user_id) throw new Error("The selected enrollment is not linked to a student account.");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", student.user_id)
    .maybeSingle();
  if (profileError) throw new Error(profileError.message);
  if (profile?.role !== "student") throw new Error("Marks can only be added for student accounts.");

  const { error } = await supabase.from("student_marks").insert({
    student_id: assignment.student_id,
    class_id: assignment.class_id,
    assessment_type: type,
    assessment_name: name,
    score,
  });
  if (error?.code === "23505") {
    throw new Error("A mark with this name and type already exists for this student in this class.");
  }
  if (error) throw new Error(error.message);

  revalidatePath("/teacher");
  revalidatePath("/student");
}

export async function updateMark(f: FormData) {
  await requireRole("teacher");
  const id = positiveInteger(text(f, "id"), "mark");
  const type = assessmentType(text(f, "assessmentType"));
  const name = assessmentName(text(f, "assessmentName"));
  const score = markScore(text(f, "score"));
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("student_marks")
    .update({ assessment_type: type, assessment_name: name, score })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error?.code === "23505") {
    throw new Error("A mark with this name and type already exists for this student in this class.");
  }
  if (error) throw new Error(error.message);
  if (!data) throw new Error("The selected mark was not found.");

  revalidatePath("/teacher");
  revalidatePath("/student");
}

export async function deleteMark(f: FormData) {
  await requireRole("teacher");
  const id = positiveInteger(text(f, "id"), "mark");
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("student_marks")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("The selected mark was not found.");

  revalidatePath("/teacher");
  revalidatePath("/student");
}

export async function updateVideo(f: FormData) {
  await requireRole("teacher");
  const id = positiveInteger(text(f, "id"), "video");
  const lesson_name = text(f, "lessonName");
  const month = text(f, "month");
  const link = text(f, "link");
  const allow_paid = f.get("allow_paid") === "true";
  const allow_late = f.get("allow_late") === "true";
  const allow_unpaid = f.get("allow_unpaid") === "true";
  const allow_free_card = f.get("allow_free_card") === "true";
  if (
    !lesson_name ||
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
    !/^https:\/\/(www\.youtube\.com|youtu\.be)\//.test(link)
  ) {
    throw new Error("Check the video details.");
  }
  const supabase = await createClient();
  const { data, error } = await supabase.from("class_videos")
    .update({ lesson_name, month, link, allow_paid, allow_late, allow_unpaid, allow_free_card })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("The selected video was not found.");
  revalidatePath("/teacher");
  revalidatePath("/student");
}

export async function deleteVideo(f: FormData) {
  await requireRole("teacher");
  const id = positiveInteger(text(f, "id"), "video");
  const supabase = await createClient();
  const { data, error } = await supabase.from("class_videos")
    .delete().eq("id", id).select("id").maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("The selected video was not found.");
  revalidatePath("/teacher");
  revalidatePath("/student");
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
  const studentCode = text(f, "studentCode").toUpperCase();
  const assignmentId = positiveInteger(text(f, "assignmentId"), "enrollment");
  const classId = positiveInteger(text(f, "classId"), "class");
  if (!name || (password && password.length < 8)) {
    throw new Error("Enter a name. A new password needs 8 or more characters.");
  }
  if (studentCode && !/^[A-Z0-9/_-]{1,20}$/.test(studentCode)) {
    throw new Error("Enter a student ID using letters, numbers, -, _ or / (up to 20 characters).");
  }
  const details = readDetails(f);

  const student = await admin.from("users")
    .select("student_id, student_code").eq("user_id", userId).single();
  if (student.error) throw new Error(student.error.message);

  if (studentCode && studentCode !== student.data.student_code) {
    const { data: existingStudentCode, error: studentCodeError } = await admin
      .from("users")
      .select("student_id")
      .eq("student_code", studentCode)
      .neq("student_id", student.data.student_id)
      .maybeSingle();
    if (studentCodeError) throw new Error(studentCodeError.message);
    if (existingStudentCode) throw new Error("That student ID is already used.");
  }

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
    .update({ name, ...details, ...(studentCode ? { student_code: studentCode } : {}) }).eq("user_id", userId);
  if (updated.error?.code === "23505") throw new Error("That student ID or NIC is already used.");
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