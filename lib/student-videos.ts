import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type StudentVideo = {
  id: number;
  class_id: number;
  month: string;
  lesson_name: string;
  link: string;
};

export async function getStudentName(): Promise<string> {
  const user = await requireRole("student");
  const supabase = await createClient();
  const { data: student, error } = await supabase
    .from("users")
    .select("name")
    .eq("user_id", user.id)
    .single();
  if (error) throw new Error(error.message);

  return student.name;
}

export async function getStudentVideos(): Promise<StudentVideo[]> {
  const user = await requireRole("student");
  const supabase = await createClient();

  const { data: student, error: studentError } = await supabase
    .from("users")
    .select("student_id")
    .eq("user_id", user.id)
    .single();
  if (studentError) throw new Error(studentError.message);

  const { data: assignments, error: assignmentsError } = await supabase
    .from("class_assignment")
    .select("class_id")
    .eq("student_id", student.student_id);
  if (assignmentsError) throw new Error(assignmentsError.message);

  const classIds = [...new Set(assignments.map((assignment) => assignment.class_id))];
  if (classIds.length === 0) return [];

  const { data: videos, error: videosError } = await supabase
    .from("class_videos")
    .select("id, class_id, month, lesson_name, link")
    .in("class_id", classIds)
    .order("month", { ascending: false })
    .order("lesson_name");
  if (videosError) throw new Error(videosError.message);

  return videos;
}
