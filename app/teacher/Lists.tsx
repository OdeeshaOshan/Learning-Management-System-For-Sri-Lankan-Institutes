import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { getClasses } from "@/lib/classes";
import { getClassPaymentGroups, getStudentPaymentView } from "@/lib/payments";
import {
  addEnrollment,
  addMark,
  deleteClass,
  deleteMark,
  deleteStudent,
  deleteVideo,
  removeEnrollment,
  saveMonthlyPayment,
  setEnrollmentFreeCard,
  updateClass,
  updateMark,
  updateStudent,
  updateVideo,
} from "./manage";
import { SearchableSelect, type SearchableOption } from "./SearchableSelect";

export async function StudentList() {
  await requireRole("teacher");
  const classes = await getClasses();
  const supabase = await createClient();
  const { data, error } = await supabase.from("class_assignment")
    .select("id, class_id, classes(class_name), users(student_id, user_id, name, phone, email, profiles(username))");
  if (error) throw new Error(error.message);
  const rows = data as unknown as {
    id: number; class_id: number;
    classes: { class_name: string };
    users: {
      student_id: number;
      user_id: string;
      name: string;
      phone: string | null;
      email: string | null;
      profiles: { username: string };
    };
  }[];
  const { data: studentData, error: studentError } = await supabase.from("users")
    .select("user_id, name, phone, email, profiles!inner(username, role)")
    .order("name");
  if (studentError) throw new Error(studentError.message);
  const students = studentData as unknown as {
    user_id: string | null;
    name: string;
    phone: string | null;
    email: string | null;
    profiles: { username: string; role: string };
  }[];
  const eligibleStudents = students.filter(
    (student): student is typeof student & { user_id: string } =>
      Boolean(student.user_id) && student.profiles.role === "student",
  );
  const classIdsByStudent = new Map<string, Set<number>>();
  const classNamesByStudent = new Map<string, Set<string>>();
  for (const row of rows) {
    const enrolledClassIds = classIdsByStudent.get(row.users.user_id) ?? new Set<number>();
    enrolledClassIds.add(row.class_id);
    classIdsByStudent.set(row.users.user_id, enrolledClassIds);

    const enrolledClassNames = classNamesByStudent.get(row.users.user_id) ?? new Set<string>();
    enrolledClassNames.add(row.classes.class_name);
    classNamesByStudent.set(row.users.user_id, enrolledClassNames);
  }
  const studentOptions: SearchableOption[] = eligibleStudents.map((student) => {
    const enrolledClasses = [
      ...(classIdsByStudent.get(student.user_id) ?? []),
      ...(classNamesByStudent.get(student.user_id) ?? []),
    ].join(" ");
    const contactDetails = [student.phone, student.email].filter(Boolean).join(" ");
    return {
      value: student.user_id,
      label: `${student.name} (@${student.profiles.username})`,
      searchText: `${student.name} ${student.profiles.username} ${contactDetails} ${enrolledClasses}`,
    };
  });
  const classOptions: SearchableOption[] = classes.map((classRow) => ({
    value: String(classRow.class_id),
    label: `${classRow.class_name} (ID: ${classRow.class_id})`,
    searchText: `${classRow.class_name} ${classRow.class_id}`,
  }));

  return (
    <section>
      <h4>Enroll a student in another class</h4>
      <form action={addEnrollment}>
        <label>
          Student:{" "}
          <SearchableSelect
            name="userId"
            label="Student to enroll"
            placeholder="Choose a student"
            searchPlaceholder="Search students by name, username, phone, email, class name or class ID"
            options={studentOptions}
            required
          />
        </label>
        <label>
          Class:{" "}
          <SearchableSelect
            name="classId"
            label="Enrollment class"
            placeholder="Choose a class"
            searchPlaceholder="Search classes by name or class ID"
            options={classOptions}
            required
          />
        </label>
        <button type="submit" disabled={studentOptions.length === 0 || classes.length === 0}>
          Add enrollment
        </button>
      </form>

      <h4>Student enrollments</h4>
      <ul>
        {rows.map((s) => {
          const enrolledClassIds = classIdsByStudent.get(s.users.user_id) ?? new Set<number>();
          const classOptionsForStudent = classes.map((classRow) => ({
            value: String(classRow.class_id),
            label: `${classRow.class_name} (ID: ${classRow.class_id})`,
            searchText: `${classRow.class_name} ${classRow.class_id}`,
            disabled:
              classRow.class_id !== s.class_id && enrolledClassIds.has(classRow.class_id),
          }));
          const contactDetails = [s.users.phone, s.users.email].filter(Boolean).join(" · ");

          return (
            <li key={s.id}>
              Student ID: {s.users.student_id} — {s.users.name} ({s.users.profiles.username}) — {s.classes.class_name}
              {contactDetails && ` · ${contactDetails}`}
              <details>
                <summary>Edit student or this enrollment</summary>
                <form action={updateStudent}>
                  <input type="hidden" name="userId" value={s.users.user_id} />
                  <input type="hidden" name="assignmentId" value={s.id} />
                  <label>Name: <input name="name" defaultValue={s.users.name} /></label>
                  <label>
                    Class:
                    <SearchableSelect
                      key={`${s.id}:${s.class_id}`}
                      name="classId"
                      label={`Class for ${s.users.name}`}
                      placeholder="Choose a class"
                      searchPlaceholder="Search classes by name or class ID"
                      options={classOptionsForStudent}
                      defaultValue={String(s.class_id)}
                      required
                    />
                  </label>
                  <label> New password (optional): <input name="password" type="password" /></label>
                  <button>Save</button>
                </form>
              </details>
              <details>
                <summary>Remove this class enrollment</summary>
                <p>This only removes the student from {s.classes.class_name}.</p>
                <form action={removeEnrollment}>
                  <input type="hidden" name="userId" value={s.users.user_id} />
                  <input type="hidden" name="assignmentId" value={s.id} />
                  <button>Confirm removal</button>
                </form>
              </details>
              <details>
                <summary>Delete student account</summary>
                <p>This removes the student account, class enrollments, and marks.</p>
                <form action={deleteStudent}>
                  <input type="hidden" name="userId" value={s.users.user_id} />
                  <button>Delete student account</button>
                </form>
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export async function ClassList() {
  await requireRole("teacher");
  const classes = await getClasses();

  return (
    <section>
      <h3>Manage classes</h3>
      <ul>
        {classes.map((classRow) => (
          <li key={classRow.class_id}>
            {classRow.class_name} (ID: {classRow.class_id})
            <details>
              <summary>Edit class</summary>
              <form action={updateClass}>
                <input type="hidden" name="classId" value={classRow.class_id} />
                <label>
                  Class name:{" "}
                  <input name="className" defaultValue={classRow.class_name} required />
                </label>
                <button>Save class</button>
              </form>
            </details>
            <details>
              <summary>Delete class</summary>
              <p>
                Confirm deletion. Classes with enrollments, lesson videos, or marks cannot be deleted.
              </p>
              <form action={deleteClass}>
                <input type="hidden" name="classId" value={classRow.class_id} />
                <input type="hidden" name="confirmation" value="delete" />
                <button>Confirm class deletion</button>
              </form>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function VideoAccessFields({
  allowPaid,
  allowLate,
  allowUnpaid,
  allowFreeCard,
}: {
  allowPaid: boolean;
  allowLate: boolean;
  allowUnpaid: boolean;
  allowFreeCard: boolean;
}) {
  return (
    <fieldset>
      <legend>Student groups allowed to watch:</legend>
      <label>
        <input type="checkbox" name="allow_paid" value="true" defaultChecked={allowPaid} /> Paid
      </label>
      <label>
        <input type="checkbox" name="allow_late" value="true" defaultChecked={allowLate} /> Late
      </label>
      <label>
        <input type="checkbox" name="allow_unpaid" value="true" defaultChecked={allowUnpaid} /> Unpaid
      </label>
      <label>
        <input type="checkbox" name="allow_free_card" value="true" defaultChecked={allowFreeCard} /> Free card
      </label>
    </fieldset>
  );
}

const paymentGroupLabels = {
  paid: "Paid",
  late: "Late",
  unpaid: "Unpaid",
  free_card: "Free card",
} as const;

export async function StudentPaymentsManager({
  studentId,
  month,
}: {
  studentId: string;
  month: string;
}) {
  await requireRole("teacher");
  const student = await getStudentPaymentView(studentId, month);

  return (
    <section>
      <h3>Payment status for {student.month}</h3>
      <p>Student ID: {student.studentId} — {student.studentName}</p>
      {student.classes.length === 0 ? (
        <p>This student has no class enrollments.</p>
      ) : (
        <ul>
          {student.classes.map((enrollment) => (
            <li key={enrollment.assignmentId}>
              <h4>{enrollment.className} (ID: {enrollment.classId})</h4>
              <form action={saveMonthlyPayment}>
                <input type="hidden" name="assignmentId" value={enrollment.assignmentId} />
                <input type="hidden" name="month" value={student.month} />
                <label>
                  Monthly status:{" "}
                  <select name="status" defaultValue={enrollment.monthlyStatus}>
                    <option value="paid">Paid</option>
                    <option value="late">Late</option>
                    <option value="unpaid">Unpaid</option>
                  </select>
                </label>
                <button>Save status</button>
              </form>
              <p>Effective group: {paymentGroupLabels[enrollment.group]}</p>
              <form action={setEnrollmentFreeCard}>
                <input type="hidden" name="assignmentId" value={enrollment.assignmentId} />
                <button
                  name="isFreeCard"
                  value={enrollment.isFreeCard ? "false" : "true"}
                >
                  {enrollment.isFreeCard ? "Remove free card" : "Assign free card"}
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export async function ClassPaymentGroups({
  classId,
  month,
}: {
  classId: string;
  month: string;
}) {
  await requireRole("teacher");
  const result = await getClassPaymentGroups(classId, month);

  return (
    <section>
      <h3>{result.className} groups for {result.month}</h3>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {result.groups.map((group) => (
          <section key={group.status}>
            <h4>{paymentGroupLabels[group.status]} ({group.students.length})</h4>
            {group.students.length === 0 ? (
              <p>No students in this group.</p>
            ) : (
              <ul>
                {group.students.map((student) => (
                  <li key={student.studentId}>
                    {student.name} (ID: {student.studentId})
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </section>
  );
}

function AssessmentTypeFields({
  defaultValue,
}: {
  defaultValue: "paper" | "exam";
}) {
  return (
    <fieldset>
      <legend>Assessment type:</legend>
      <label>
        <input
          type="radio"
          name="assessmentType"
          value="paper"
          defaultChecked={defaultValue === "paper"}
          required
        />{" "}
        Paper
      </label>
      <label>
        <input
          type="radio"
          name="assessmentType"
          value="exam"
          defaultChecked={defaultValue === "exam"}
          required
        />{" "}
        Exam
      </label>
    </fieldset>
  );
}

export async function MarksList() {
  await requireRole("teacher");
  const supabase = await createClient();
  const { data: assignmentData, error: assignmentError } = await supabase
    .from("class_assignment")
    .select("id, student_id, class_id, classes(class_name), users(name, phone, email, profiles!inner(username, role))");
  if (assignmentError) throw new Error(assignmentError.message);
  const assignments = assignmentData as unknown as {
    id: number;
    student_id: number;
    class_id: number;
    classes: { class_name: string };
    users: {
      name: string;
      phone: string | null;
      email: string | null;
      profiles: { username: string; role: string };
    };
  }[];
  const assignmentOptions: SearchableOption[] = assignments
    .filter((assignment) => assignment.users.profiles.role === "student")
    .map((assignment) => ({
      value: String(assignment.id),
      label: `${assignment.users.name} (@${assignment.users.profiles.username}) — ${assignment.classes.class_name} (ID: ${assignment.class_id})`,
      searchText: [
        assignment.users.name,
        assignment.users.profiles.username,
        assignment.users.phone,
        assignment.users.email,
        assignment.classes.class_name,
        assignment.class_id,
      ].filter(Boolean).join(" "),
    }));

  const { data: markData, error: markError } = await supabase
    .from("student_marks")
    .select("id, student_id, class_id, assessment_type, assessment_name, score, classes(class_name), users(name, profiles(username))")
    .order("class_id")
    .order("assessment_type")
    .order("assessment_name");
  if (markError) throw new Error(markError.message);
  const marks = markData as unknown as {
    id: number;
    class_id: number;
    assessment_type: "paper" | "exam";
    assessment_name: string;
    score: number;
    classes: { class_name: string };
    users: { name: string; profiles: { username: string } };
  }[];

  return (
    <section>
      <h3>Student marks</h3>
      <form action={addMark}>
        <label>
          Student and class:
          <SearchableSelect
            name="assignmentId"
            label="Student class enrollment"
            placeholder="Choose a student and class"
            searchPlaceholder="Search by student name, username, phone, email, class name or class ID"
            options={assignmentOptions}
            required
          />
        </label>
        <AssessmentTypeFields defaultValue="paper" />
        <label>
          Assessment name: <input name="assessmentName" required />
        </label>
        <label>
          Mark (0–100):{" "}
          <input name="score" type="number" min={0} max={100} step={1} required />
        </label>
        <button type="submit" disabled={assignmentOptions.length === 0}>
          Add mark
        </button>
      </form>

      <h4>Recorded marks</h4>
      {marks.length === 0 ? (
        <p>No marks have been recorded.</p>
      ) : (
        <ul>
          {marks.map((mark) => (
            <li key={mark.id}>
              {mark.classes.class_name} (ID: {mark.class_id}) — {mark.users.name} (@
              {mark.users.profiles.username}) — {mark.assessment_type === "paper" ? "Paper" : "Exam"}: {mark.assessment_name} —{" "}
              {mark.score}/100
              <details>
                <summary>Edit mark</summary>
                <form action={updateMark}>
                  <input type="hidden" name="id" value={mark.id} />
                  <AssessmentTypeFields defaultValue={mark.assessment_type} />
                  <label>
                    Assessment name:{" "}
                    <input name="assessmentName" defaultValue={mark.assessment_name} required />
                  </label>
                  <label>
                    Mark (0–100):{" "}
                    <input
                      name="score"
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      defaultValue={mark.score}
                      required
                    />
                  </label>
                  <button>Save mark</button>
                </form>
              </details>
              <details>
                <summary>Delete mark</summary>
                <p>Confirm deletion of this mark.</p>
                <form action={deleteMark}>
                  <input type="hidden" name="id" value={mark.id} />
                  <button>Confirm mark deletion</button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export async function VideoList() {
  await requireRole("teacher");
  const supabase = await createClient();
  const { data, error } = await supabase.from("class_videos")
    .select("id, month, lesson_name, link, allow_paid, allow_late, allow_unpaid, allow_free_card")
    .order("month");
  if (error) throw new Error(error.message);

  return (
    <ul>
      {data.map((v) => (
        <li key={v.id}>
          {v.month}: {v.lesson_name}
          <details>
            <summary>Edit</summary>
            <form action={updateVideo}>
              <input type="hidden" name="id" value={v.id} />
              <label>Month: <input name="month" type="month" defaultValue={v.month} /></label>
              <label> Lesson: <input name="lessonName" defaultValue={v.lesson_name} /></label>
              <label> Link: <input name="link" type="url" defaultValue={v.link} /></label>
              <VideoAccessFields
                allowPaid={v.allow_paid}
                allowLate={v.allow_late}
                allowUnpaid={v.allow_unpaid}
                allowFreeCard={v.allow_free_card}
              />
              <button>Save</button>
            </form>
          </details>
          <details>
            <summary>Delete</summary>
            <form action={deleteVideo}>
              <input type="hidden" name="id" value={v.id} />
              <button>Yes, delete this video</button>
            </form>
          </details>
        </li>
      ))}
    </ul>
  );
}