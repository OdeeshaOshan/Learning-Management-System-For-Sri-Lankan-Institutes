import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { getClasses } from "@/lib/classes";
import { updateStudent, deleteStudent, updateVideo, deleteVideo } from "./manage";

export async function StudentList() {
  await requireRole("teacher");
  const classes = await getClasses();
  const supabase = await createClient();
  const { data, error } = await supabase.from("class_assignment")
    .select("id, class_id, users(user_id, name, profiles(username))");
  if (error) throw new Error(error.message);
  const rows = data as unknown as {
    id: number; class_id: number;
    users: { user_id: string; name: string; profiles: { username: string } };
  }[];

  return (
    <ul>
      {rows.map((s) => (
        <li key={s.id}>
          {s.users.name} ({s.users.profiles.username})
          <details>
            <summary>Edit</summary>
            <form action={updateStudent}>
              <input type="hidden" name="userId" value={s.users.user_id} />
              <input type="hidden" name="assignmentId" value={s.id} />
              <label>Name: <input name="name" defaultValue={s.users.name} /></label>
              <label> Class: <select name="classId" defaultValue={s.class_id}>
                {classes.map((c) => <option key={c.class_id} value={c.class_id}>{c.class_name}</option>)}
              </select></label>
              <label> New password (optional): <input name="password" type="password" /></label>
              <button>Save</button>
            </form>
          </details>
          <details>
            <summary>Delete</summary>
            <form action={deleteStudent}>
              <input type="hidden" name="userId" value={s.users.user_id} />
              <button>Yes, delete this student</button>
            </form>
          </details>
        </li>
      ))}
    </ul>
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