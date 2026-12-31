import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { getClasses } from "@/lib/classes";
import {
  addEnrollment,
  deleteClass,
  deleteStudent,
  deleteVideo,
  removeEnrollment,
  updateClass,
  updateStudent,
  updateVideo,
} from "./manage";
import { SearchableSelect, type SearchableOption } from "./SearchableSelect";

export async function StudentList() {
  await requireRole("teacher");
  const classes = await getClasses();
  const supabase = await createClient();
  const { data, error } = await supabase.from("class_assignment")
    .select("id, class_id, classes(class_name), users(user_id, name, phone, email, profiles(username))");
  if (error) throw new Error(error.message);
  const rows = data as unknown as {
    id: number; class_id: number;
    classes: { class_name: string };
    users: {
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
              {s.users.name} ({s.users.profiles.username}) — {s.classes.class_name}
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
                <p>This removes the student account and all its class enrollments.</p>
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
                Confirm deletion. Classes with student enrollments or lesson videos cannot be deleted.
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

export async function VideoList() {
  await requireRole("teacher");
  const supabase = await createClient();
  const { data, error } = await supabase.from("class_videos")
    .select("id, month, lesson_name, link").order("month");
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