import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { logout } from "@/app/actions";
import { createClass } from "./actions";
import { addStudent } from "./actions"
import { connection } from "next/server";
import { getStudents } from "@/lib/students";
import { getClasses } from "@/lib/classes";
import { addVideo } from "./actions";
import { StudentList, VideoList } from "./Lists";


async function TeacherContent() {
  await connection();
  await requireRole("teacher");

  const classes = await getClasses();
  const students = await getStudents();

  return (
    <main>
      <h1>Teacher dashboard</h1>
      <form action={logout}>
        <button>Log out</button>
      </form>

      <hr />
      <h2>1. Create a class</h2>
      <form action={createClass}>
        <p><label>Class name: <input name="className" placeholder="Grade 10 Maths" /></label></p>
        <button type="submit">Create class</button>
      </form>

      <hr />
      <h2>2. Add a student</h2>
      <form action={addStudent}>
        <p><label>Full name: <input name="name" /></label></p>
        <p><label>Username (for login): <input name="username" /></label></p>
        <p><label>Password: <input name="password" type="password" /></label></p>
        <p>
          <label>Class:{" "}
            <select name="classId">
              <option value="">Choose a class</option>
              {classes?.map((c) => (
                <option key={c.class_id} value={c.class_id}>{c.class_name}</option>
              ))}
            </select>
          </label>
        </p>
        <button type="submit">Add student</button>
      </form>

      <h3>Student list</h3>
      <StudentList/>

      <hr />
      <h2>3. Add a lesson video</h2>
      <form action={addVideo}>
        <p>
          <label>Class:{" "}
            <select name="classId">
              <option value="">Choose a class</option>
              {classes?.map((c) => (
                <option key={c.class_id} value={c.class_id}>{c.class_name}</option>
              ))}
            </select>
          </label>
        </p>
        <p><label>Month: <input name="month" type="month" /></label></p>
        <p><label>Lesson name: <input name="lessonName" /></label></p>
        <p><label>YouTube link: <input name="link" type="url" /></label></p>
        <button type="submit">Add video</button>
      </form>
      <VideoList/>
    </main>
  );
}

export default function Teacher() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <TeacherContent />
    </Suspense>
  );
}