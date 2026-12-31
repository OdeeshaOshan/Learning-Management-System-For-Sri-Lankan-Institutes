import { requireRole } from "@/lib/auth";
import { getClasses } from "@/lib/classes";
import { createClient } from "@/lib/supabase/server";

export type TeacherPaymentCounts = {
  paid: number;
  late: number;
  unpaid: number;
  freeCard: number;
};

export type TeacherOverviewData = {
  month: string;
  classCount: number;
  studentCount: number;
  paymentCounts: TeacherPaymentCounts;
  classes: { class_id: number; class_name: string }[];
};

function currentColomboMonth() {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  if (!year || !month) throw new Error("Could not determine the current month.");
  return `${year}-${month}`;
}

export async function getTeacherOverview(): Promise<TeacherOverviewData> {
  await requireRole("teacher");
  const supabase = await createClient();
  const month = currentColomboMonth();
  const [classes, studentsResult] = await Promise.all([
    getClasses(),
    supabase
      .from("users")
      .select("student_id, profiles!inner(role)")
      .eq("profiles.role", "student"),
  ]);
  if (studentsResult.error) throw new Error(studentsResult.error.message);

  const studentIds = studentsResult.data.map((student) => student.student_id);
  const paymentCounts: TeacherPaymentCounts = {
    paid: 0,
    late: 0,
    unpaid: 0,
    freeCard: 0,
  };

  if (studentIds.length > 0) {
    const { data: assignments, error: assignmentsError } = await supabase
      .from("class_assignment")
      .select("id, is_free_card")
      .in("student_id", studentIds);
    if (assignmentsError) throw new Error(assignmentsError.message);

    const assignmentIds = assignments.map((assignment) => assignment.id);
    const paymentStatusByAssignment = new Map<number, string>();
    if (assignmentIds.length > 0) {
      const { data: payments, error: paymentsError } = await supabase
        .from("enrollment_payments")
        .select("assignment_id, status")
        .eq("month", month)
        .in("assignment_id", assignmentIds);
      if (paymentsError) throw new Error(paymentsError.message);

      for (const payment of payments) {
        paymentStatusByAssignment.set(payment.assignment_id, payment.status);
      }
    }

    for (const assignment of assignments) {
      if (assignment.is_free_card) {
        paymentCounts.freeCard++;
        continue;
      }

      const status = paymentStatusByAssignment.get(assignment.id) ?? "unpaid";
      if (status !== "paid" && status !== "late" && status !== "unpaid") {
        throw new Error("An enrollment has an invalid monthly payment status.");
      }
      paymentCounts[status]++;
    }
  }

  return {
    month,
    classCount: classes.length,
    studentCount: studentsResult.data.length,
    paymentCounts,
    classes: classes.slice(0, 3),
  };
}
