import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type StudentMark = {
  id: number;
  class_id: number;
  class_name: string;
  assessment_type: "paper" | "exam";
  assessment_name: string;
  score: number;
};

export async function getStudentMarks(): Promise<StudentMark[]> {
  const user = await requireRole("student");
  const supabase = await createClient();

  const { data: student, error: studentError } = await supabase
    .from("users")
    .select("student_id")
    .eq("user_id", user.id)
    .single();
  if (studentError) throw new Error(studentError.message);

  const { data, error } = await supabase
    .from("student_marks")
    .select("id, class_id, assessment_type, assessment_name, score, classes(class_name)")
    .eq("student_id", student.student_id)
    .order("class_id")
    .order("assessment_type")
    .order("assessment_name");
  if (error) throw new Error(error.message);

  const rows = data as unknown as (Omit<StudentMark, "class_name"> & {
    classes: { class_name: string } | { class_name: string }[] | null;
  })[];

  return rows.map((mark) => {
    const classRow = Array.isArray(mark.classes) ? mark.classes[0] : mark.classes;
    if (!classRow) throw new Error("A class record is missing for a student mark.");

    return {
      id: mark.id,
      class_id: mark.class_id,
      class_name: classRow.class_name,
      assessment_type: mark.assessment_type,
      assessment_name: mark.assessment_name,
      score: mark.score,
    };
  });
}
