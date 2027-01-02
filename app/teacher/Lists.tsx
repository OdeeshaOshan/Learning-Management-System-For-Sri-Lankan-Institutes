import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { StudentFields } from "@/app/StudentFields";
import { DETAIL_COLUMNS, type Details } from "@/lib/student-details";
import { getClasses } from "@/lib/classes";
import { getClassPaymentGroups, getStudentPaymentView } from "@/lib/payments";
import { SearchableSelect } from "./SearchableSelect";
import { ActionForm, Modal, ScrollableList, SearchList } from "./ui";

async function classOptions() {
  return (await getClasses()).map((c) => ({ value: String(c.class_id), label: `${c.class_name} (ID: ${c.class_id})` }));
}

async function getEnrollments() {
  await requireRole("teacher");
  const supabase = await createClient();
  const { data, error } = await supabase.from("class_assignment")
    .select(`id, class_id, is_free_card, classes(class_name), users(student_id, student_code, user_id, name, phone, email, ${DETAIL_COLUMNS}, profiles(username))`);
  if (error) throw new Error(error.message);
  return data as unknown as {
    id: number; class_id: number; is_free_card: boolean;
    classes: { class_name: string };
    users: Partial<Details> & { student_id: number; student_code: string | null; user_id: string; name: string; phone: string | null; email: string | null; profiles: { username: string } };
  }[];
}
type Enrollment = Awaited<ReturnType<typeof getEnrollments>>[number];
const searchText = (r: Enrollment) =>
  [r.users.name, r.users.profiles.username, r.users.student_code, r.users.student_id, r.users.phone, r.users.email, r.classes.class_name, r.class_id].join(" ");

export async function ClassList() {
  await requireRole("teacher");
  const classes = await getClasses();
  return (
    <section className="card">
      <h2 className="text-xl font-extrabold">Manage classes</h2>
      <SearchList placeholder="Search by class name or ID" empty="No classes yet." items={classes.map((c) => ({
        id: c.class_id,
        text: `${c.class_name} ${c.class_id}`,
        node: (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-extrabold">{c.class_name} <span className="font-normal text-muted">ID: {c.class_id}</span></p>
            <div className="flex gap-2">
              <Modal trigger="Edit class" title="Edit class">
                <ActionForm name="updateClass" submit="Save">
                  <input type="hidden" name="classId" value={c.class_id} />
                  <label className="label">Class name<input className="field" name="className" defaultValue={c.class_name} required /></label>
                </ActionForm>
              </Modal>
              <Modal trigger="Delete class" title="Delete this class?" danger>
                <ActionForm name="deleteClass" submit="Delete class" danger>
                  <p className="text-sm text-muted">{c.class_name} will be permanently deleted. A class with students, videos or marks can’t be deleted.</p>
                  <input type="hidden" name="classId" value={c.class_id} />
                  <input type="hidden" name="confirmation" value="delete" />
                </ActionForm>
              </Modal>
            </div>
          </div>
        ),
      }))} />
    </section>
  );
}

export async function StudentList() {
  const rows = await getEnrollments();
  const classes = await classOptions();
  const supabase = await createClient();
  const { data, error } = await supabase.from("users").select("user_id, student_id, student_code, name, phone, email, profiles!inner(username, role)").order("name");
  if (error) throw new Error(error.message);
  const students = (data as unknown as { user_id: string; student_id: number; student_code: string | null; name: string; phone: string | null; email: string | null; profiles: { username: string; role: string } }[])
    .filter((s) => s.user_id && s.profiles.role === "student");

  return (
    <>
      <section className="card">
        <h2 className="text-xl font-extrabold">Enroll in another class</h2>
        <ActionForm name="addEnrollment" submit="Add enrollment" reset>
          <SearchableSelect name="userId" label="Student" searchPlaceholder="Name, student ID, username, phone or email"
            options={students.map((s) => ({ value: s.user_id, label: `${s.name} (ID ${s.student_code ?? s.student_id}, @${s.profiles.username})`, searchText: `${s.student_code ?? ""} ${s.student_id} ${s.phone ?? ""} ${s.email ?? ""}` }))} required />
          <SearchableSelect name="classId" label="Class" searchPlaceholder="Class name or ID" options={classes} required />
        </ActionForm>
      </section>
      <section className="card">
        <h2 className="text-xl font-extrabold">Student enrollments</h2>
        <SearchList placeholder="Search name, username, ID, phone, email or class" empty="No enrollments yet." items={rows.map((r) => ({
          id: r.id,
          text: searchText(r),
          node: (
            <div className="grid gap-2">
              <p className="font-extrabold">{r.users.name} <span className="font-normal text-muted">@{r.users.profiles.username} · ID {r.users.student_code ?? r.users.student_id}</span></p>
              <p className="text-sm text-muted">{[r.classes.class_name, r.users.phone, r.users.email].filter(Boolean).join(" · ")}</p>
              <details className="text-sm">
                <summary className="cursor-pointer font-bold text-accent">More details</summary>
                <p>NIC: {r.users.nic ?? "—"} · Born: {r.users.date_of_birth ?? "—"}</p>
                <p>Address: {r.users.address ?? "—"}</p>
                <p>School: {r.users.school ?? "—"} · Shy: {r.users.shy ?? "—"} · Exam year: {r.users.exam_year ?? "—"}</p>
                <p>Guardian: {r.users.guardian_mobile ?? "—"}</p>
              </details>
              <div className="flex flex-wrap gap-2">
                <Modal trigger="Edit" title="Edit student">
                  <ActionForm name="updateStudent" submit="Save">
                    <input type="hidden" name="userId" value={r.users.user_id} />
                    <input type="hidden" name="assignmentId" value={r.id} />
                    <label className="label">Student ID<input className="field" name="studentCode" defaultValue={r.users.student_code ?? ""} maxLength={20} /></label>
                    <label className="label">Name<input className="field" name="name" defaultValue={r.users.name} required /></label>
                    <StudentFields d={r.users} />
                    <SearchableSelect name="classId" label="Class" searchPlaceholder="Class name or ID" options={classes} defaultValue={String(r.class_id)} />
                    <label className="label">New password (optional)<input className="field" name="password" type="password" minLength={8} /></label>
                  </ActionForm>
                </Modal>
                <Modal trigger="Remove from class" title="Remove from this class?" danger>
                  <ActionForm name="removeEnrollment" submit="Remove" danger>
                    <p className="text-sm text-muted">{r.users.name} will be removed from {r.classes.class_name}.</p>
                    <input type="hidden" name="userId" value={r.users.user_id} />
                    <input type="hidden" name="assignmentId" value={r.id} />
                  </ActionForm>
                </Modal>
                <Modal trigger="Delete account" title="Delete student account?" danger>
                  <ActionForm name="deleteStudent" submit="Delete account" danger>
                    <p className="text-sm text-muted">This permanently removes {r.users.name}’s account, enrollments and marks.</p>
                    <input type="hidden" name="userId" value={r.users.user_id} />
                  </ActionForm>
                </Modal>
              </div>
            </div>
          ),
        }))} />
      </section>
    </>
  );
}

export async function PaymentList({ month }: { month: string }) {
  const rows = await getEnrollments();
  const supabase = await createClient();
  const { data, error } = await supabase.from("enrollment_payments").select("assignment_id, status").eq("month", month);
  if (error) throw new Error(error.message);
  const status = new Map(data.map((p) => [p.assignment_id as number, p.status as string]));

  return (
    <section className="card" key={month}>
      <SearchList placeholder="Search name, email, phone, username or student ID" empty="No enrollments yet." items={rows.map((r) => ({
        id: r.id,
        text: searchText(r),
        node: (
          <div className="grid gap-3">
            <p className="font-extrabold">{r.users.name} <span className="font-normal text-muted">ID {r.users.student_code ?? r.users.student_id} · {r.classes.class_name}{r.is_free_card ? " · Free card" : ""}</span></p>
            <ActionForm name="saveMonthlyPayment" submit="Save status" className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="assignmentId" value={r.id} />
              <input type="hidden" name="month" value={month} />
              <select className="field !w-40" name="status" aria-label="Payment status" defaultValue={status.get(r.id) ?? "unpaid"}>
                <option value="paid">Paid</option><option value="late">Late</option><option value="unpaid">Unpaid</option>
              </select>
            </ActionForm>
            <ActionForm name="setEnrollmentFreeCard" submit={r.is_free_card ? "Remove free card" : "Give free card"}>
              <input type="hidden" name="assignmentId" value={r.id} />
              <input type="hidden" name="isFreeCard" value={String(!r.is_free_card)} />
            </ActionForm>
          </div>
        ),
      }))} />
    </section>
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
    <section className="card">
      <div>
        <h2 className="text-xl font-extrabold">Payment status for {student.month}</h2>
        <p className="mt-1 text-sm text-muted">
          Student ID: {student.studentId} · {student.studentName}
        </p>
      </div>
      {student.classes.length === 0 ? (
        <p className="text-sm text-muted">This student has no class enrollments.</p>
      ) : (
        <ScrollableList>
          {student.classes.map((enrollment) => (
            <li key={enrollment.assignmentId} className="grid gap-3 rounded-xl border border-line p-3">
              <div>
                <h3 className="font-extrabold">
                  {enrollment.className} (ID: {enrollment.classId})
                </h3>
                <p className="mt-1 text-sm text-muted">
                  Effective group: {paymentGroupLabels[enrollment.group]}
                </p>
              </div>
              <ActionForm
                name="saveMonthlyPayment"
                submit="Save status"
                className="flex flex-wrap items-end gap-3"
              >
                <input type="hidden" name="assignmentId" value={enrollment.assignmentId} />
                <input type="hidden" name="month" value={student.month} />
                <label className="label min-w-40">
                  Monthly status
                  <select
                    className="field"
                    name="status"
                    defaultValue={enrollment.monthlyStatus}
                  >
                    <option value="paid">Paid</option>
                    <option value="late">Late</option>
                    <option value="unpaid">Unpaid</option>
                  </select>
                </label>
              </ActionForm>
              <ActionForm
                name="setEnrollmentFreeCard"
                submit={enrollment.isFreeCard ? "Remove free card" : "Assign free card"}
                className="flex flex-wrap items-center gap-2"
              >
                <input type="hidden" name="assignmentId" value={enrollment.assignmentId} />
                <input
                  type="hidden"
                  name="isFreeCard"
                  value={String(!enrollment.isFreeCard)}
                />
              </ActionForm>
            </li>
          ))}
        </ScrollableList>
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
    <section className="grid gap-4">
      <h2 className="text-xl font-extrabold">
        {result.className} groups for {result.month}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {result.groups.map((group) => (
          <section key={group.status} className="card">
            <h3 className="font-extrabold">
              {paymentGroupLabels[group.status]} ({group.students.length})
            </h3>
            {group.students.length === 0 ? (
              <p className="text-sm text-muted">No students in this group.</p>
            ) : (
              <ScrollableList className="grid gap-2">
                {group.students.map((student) => (
                  <li key={student.studentId} className="text-sm">
                    {student.name} (ID: {student.studentId})
                  </li>
                ))}
              </ScrollableList>
            )}
          </section>
        ))}
      </div>
    </section>
  );
}

export function VideoAccessFields({ allow = [true, false, false, true] }: { allow?: boolean[] }) {
  const boxes = [["allow_paid", "Paid"], ["allow_late", "Late"], ["allow_unpaid", "Unpaid"], ["allow_free_card", "Free card"]];
  return (
    <fieldset className="flex flex-wrap gap-4 rounded-xl border border-line p-3 text-sm">
      <legend className="px-1 font-extrabold">Who can watch?</legend>
      {boxes.map(([name, label], i) => (
        <label key={name} className="flex min-h-11 items-center gap-2"><input type="checkbox" name={name} value="true" defaultChecked={allow[i]} className="size-5 accent-accent" />{label}</label>
      ))}
    </fieldset>
  );
}

export function MonthField({ value }: { value?: string }) {
  return (
    <label className="label">Month
      <input className="field" name="month" type="month" defaultValue={value} placeholder="2027-01" required />
      <span className="font-normal text-muted">Example: January 2027, typed as 2027-01</span>
    </label>
  );
}

export async function VideoList() {
  await requireRole("teacher");
  const classes = await getClasses();
  const supabase = await createClient();
  const { data, error } = await supabase.from("class_videos")
    .select("id, class_id, month, lesson_name, link, allow_paid, allow_late, allow_unpaid, allow_free_card")
    .order("month", { ascending: false });
  if (error) throw new Error(error.message);

  return (
    <section className="card">
      <h2 className="text-xl font-extrabold">Your videos</h2>
      <SearchList placeholder="Search lesson, class or month (2027-01)" empty="No videos yet." items={data.map((v) => {
        const className = classes.find((c) => c.class_id === v.class_id)?.class_name ?? "";
        return {
          id: v.id,
          text: `${v.lesson_name} ${className} ${v.class_id} ${v.month}`,
          node: (
            <div className="grid gap-2">
              <p className="font-extrabold">{v.lesson_name}</p>
              <p className="text-sm text-muted">{className} · {v.month}</p>
              <div className="flex gap-2">
                <Modal trigger="Edit" title="Edit video">
                  <ActionForm name="updateVideo" submit="Save">
                    <input type="hidden" name="id" value={v.id} />
                    <MonthField value={v.month} />
                    <label className="label">Lesson name<input className="field" name="lessonName" defaultValue={v.lesson_name} required /></label>
                    <label className="label">YouTube link<input className="field" name="link" type="url" defaultValue={v.link} required /></label>
                    <VideoAccessFields allow={[v.allow_paid, v.allow_late, v.allow_unpaid, v.allow_free_card]} />
                  </ActionForm>
                </Modal>
                <Modal trigger="Delete" title="Delete this video?" danger>
                  <ActionForm name="deleteVideo" submit="Delete video" danger>
                    <p className="text-sm text-muted">{v.lesson_name} will be removed for all students.</p>
                    <input type="hidden" name="id" value={v.id} />
                  </ActionForm>
                </Modal>
              </div>
            </div>
          ),
        };
      })} />
    </section>
  );
}

function MarkFields({ type = "paper", name, score }: { type?: string; name?: string; score?: number }) {
  return (
    <>
      <label className="label">Type<select className="field" name="assessmentType" defaultValue={type}><option value="paper">Paper</option><option value="exam">Exam</option></select></label>
      <label className="label">Assessment name<input className="field" name="assessmentName" defaultValue={name} required /></label>
      <label className="label">Mark (0–100)<input className="field" name="score" type="number" min={0} max={100} step={1} defaultValue={score} required /></label>
    </>
  );
}

export async function MarksList() {
  const rows = await getEnrollments();
  const supabase = await createClient();
  const { data, error } = await supabase.from("student_marks")
    .select("id, class_id, assessment_type, assessment_name, score, classes(class_name), users(name, profiles(username))")
    .order("class_id");
  if (error) throw new Error(error.message);
  const marks = data as unknown as {
    id: number; class_id: number; assessment_type: string; assessment_name: string; score: number;
    classes: { class_name: string }; users: { name: string; profiles: { username: string } };
  }[];

  return (
    <>
      <section className="card">
        <h2 className="text-xl font-extrabold">Add a mark</h2>
        <ActionForm name="addMark" submit="Add mark" reset>
          <SearchableSelect name="assignmentId" label="Student and class" searchPlaceholder="Name, ID, phone, email or class"
            options={rows.map((r) => ({ value: String(r.id), label: `${r.users.name} — ${r.classes.class_name}`, searchText: searchText(r) }))} required />
          <MarkFields />
        </ActionForm>
      </section>
      <section className="card">
        <h2 className="text-xl font-extrabold">Recorded marks</h2>
        <SearchList placeholder="Search student, class, assessment, paper or exam" empty="No marks yet." items={marks.map((m) => ({
          id: m.id,
          text: `${m.users.name} ${m.users.profiles.username} ${m.classes.class_name} ${m.class_id} ${m.assessment_name} ${m.assessment_type}`,
          node: (
            <div className="grid gap-2">
              <p className="flex justify-between gap-3 font-extrabold"><span>{m.users.name}</span><span>{m.score}/100</span></p>
              <p className="text-sm text-muted">{m.classes.class_name} · {m.assessment_type === "paper" ? "Paper" : "Exam"} · {m.assessment_name}</p>
              <div className="flex gap-2">
                <Modal trigger="Edit" title="Edit mark">
                  <ActionForm name="updateMark" submit="Save">
                    <input type="hidden" name="id" value={m.id} />
                    <MarkFields type={m.assessment_type} name={m.assessment_name} score={m.score} />
                  </ActionForm>
                </Modal>
                <Modal trigger="Delete" title="Delete this mark?" danger>
                  <ActionForm name="deleteMark" submit="Delete mark" danger>
                    <p className="text-sm text-muted">{m.users.name}: {m.assessment_name}</p>
                    <input type="hidden" name="id" value={m.id} />
                  </ActionForm>
                </Modal>
              </div>
            </div>
          ),
        }))} />
      </section>
    </>
  );
}
