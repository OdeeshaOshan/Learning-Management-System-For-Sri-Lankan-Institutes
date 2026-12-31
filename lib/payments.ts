import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type MonthlyPaymentStatus = "paid" | "late" | "unpaid";
export type EnrollmentPaymentGroup = MonthlyPaymentStatus | "free_card";

export type StudentPaymentClass = {
  assignmentId: number;
  classId: number;
  className: string;
  isFreeCard: boolean;
  monthlyStatus: MonthlyPaymentStatus;
  group: EnrollmentPaymentGroup;
};

export type StudentPaymentView = {
  studentId: number;
  studentName: string;
  month: string;
  classes: StudentPaymentClass[];
};

export type ClassPaymentGroup = {
  status: EnrollmentPaymentGroup;
  students: { studentId: number; name: string }[];
};

const paymentStatuses: MonthlyPaymentStatus[] = ["paid", "late", "unpaid"];

function parsePositiveInteger(value: string, label: string) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new Error(`Choose a valid ${label}.`);
  }
  return parsed;
}

function validateMonth(month: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new Error("Choose a valid month.");
  }
}

function readPaymentStatus(value: string): MonthlyPaymentStatus {
  if (!paymentStatuses.includes(value as MonthlyPaymentStatus)) {
    throw new Error("An enrollment has an invalid monthly payment status.");
  }
  return value as MonthlyPaymentStatus;
}

export async function getStudentPaymentView(
  studentIdValue: string,
  month: string,
): Promise<StudentPaymentView> {
  await requireRole("teacher");
  const studentId = parsePositiveInteger(studentIdValue, "student ID");
  validateMonth(month);

  const supabase = await createClient();
  const { data: student, error: studentError } = await supabase
    .from("users")
    .select("student_id, user_id, name")
    .eq("student_id", studentId)
    .maybeSingle();
  if (studentError) throw new Error(studentError.message);
  if (!student?.user_id) throw new Error("No student was found with that student ID.");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", student.user_id)
    .maybeSingle();
  if (profileError) throw new Error(profileError.message);
  if (profile?.role !== "student") throw new Error("That ID does not belong to a student.");

  const { data: assignments, error: assignmentsError } = await supabase
    .from("class_assignment")
    .select("id, class_id, is_free_card, classes(class_name)")
    .eq("student_id", studentId)
    .order("class_id");
  if (assignmentsError) throw new Error(assignmentsError.message);

  const assignmentIds = assignments.map((assignment) => assignment.id);
  const paymentsByAssignment = new Map<number, MonthlyPaymentStatus>();
  if (assignmentIds.length > 0) {
    const { data: payments, error: paymentsError } = await supabase
      .from("enrollment_payments")
      .select("assignment_id, status")
      .eq("month", month)
      .in("assignment_id", assignmentIds);
    if (paymentsError) throw new Error(paymentsError.message);

    for (const payment of payments) {
      paymentsByAssignment.set(payment.assignment_id, readPaymentStatus(payment.status));
    }
  }

  const assignmentRows = assignments as unknown as {
    id: number;
    class_id: number;
    is_free_card: boolean;
    classes: { class_name: string } | { class_name: string }[];
  }[];
  const classes = assignmentRows.map((assignment) => {
    const monthlyStatus = paymentsByAssignment.get(assignment.id) ?? "unpaid";
    const classRow = Array.isArray(assignment.classes)
      ? assignment.classes[0]
      : assignment.classes;
    if (!classRow) throw new Error("An enrollment refers to a missing class.");
    const group: EnrollmentPaymentGroup = assignment.is_free_card ? "free_card" : monthlyStatus;
    return {
      assignmentId: assignment.id,
      classId: assignment.class_id,
      className: classRow.class_name,
      isFreeCard: assignment.is_free_card,
      monthlyStatus,
      group,
    };
  });

  return { studentId, studentName: student.name, month, classes };
}

export async function getClassPaymentGroups(classIdValue: string, month: string) {
  await requireRole("teacher");
  const classId = parsePositiveInteger(classIdValue, "class");
  validateMonth(month);

  const supabase = await createClient();
  const { data: classRow, error: classError } = await supabase
    .from("classes")
    .select("class_id, class_name")
    .eq("class_id", classId)
    .maybeSingle();
  if (classError) throw new Error(classError.message);
  if (!classRow) throw new Error("The selected class was not found.");

  const { data: assignments, error: assignmentsError } = await supabase
    .from("class_assignment")
    .select("id, student_id, is_free_card, users(name, user_id, profiles!inner(role))")
    .eq("class_id", classId)
    .order("student_id");
  if (assignmentsError) throw new Error(assignmentsError.message);

  const assignmentRows = assignments as unknown as {
    id: number;
    student_id: number;
    is_free_card: boolean;
    users:
      | {
          name: string;
          profiles: { role: string } | { role: string }[];
        }
      | {
          name: string;
          profiles: { role: string } | { role: string }[];
        }[];
  }[];
  const studentAssignments = assignmentRows.flatMap((assignment) => {
    const user = Array.isArray(assignment.users) ? assignment.users[0] : assignment.users;
    if (!user) throw new Error("An enrollment refers to a missing student.");
    const profile = Array.isArray(user.profiles) ? user.profiles[0] : user.profiles;
    if (!profile) throw new Error("An enrolled user has no profile.");
    return profile.role === "student" ? [{ ...assignment, student: user }] : [];
  });
  const assignmentIds = studentAssignments.map((assignment) => assignment.id);
  const paymentsByAssignment = new Map<number, MonthlyPaymentStatus>();
  if (assignmentIds.length > 0) {
    const { data: payments, error: paymentsError } = await supabase
      .from("enrollment_payments")
      .select("assignment_id, status")
      .eq("month", month)
      .in("assignment_id", assignmentIds);
    if (paymentsError) throw new Error(paymentsError.message);

    for (const payment of payments) {
      paymentsByAssignment.set(payment.assignment_id, readPaymentStatus(payment.status));
    }
  }

  const groupMap = new Map<EnrollmentPaymentGroup, { studentId: number; name: string }[]>(
    [["paid", []], ["late", []], ["unpaid", []], ["free_card", []]],
  );
  for (const assignment of studentAssignments) {
    const monthlyStatus = paymentsByAssignment.get(assignment.id) ?? "unpaid";
    const group: EnrollmentPaymentGroup = assignment.is_free_card
      ? "free_card"
      : monthlyStatus;
    const students = groupMap.get(group);
    if (!students) throw new Error("Could not categorize an enrollment payment.");
    students.push({
      studentId: assignment.student_id,
      name: assignment.student.name,
    });
  }

  const groups = (["paid", "late", "unpaid", "free_card"] as const).map((status) => {
    const students = groupMap.get(status);
    if (!students) throw new Error("Could not load a payment group.");
    return { status, students };
  });

  return { classId, className: classRow.class_name, month, groups };
}
