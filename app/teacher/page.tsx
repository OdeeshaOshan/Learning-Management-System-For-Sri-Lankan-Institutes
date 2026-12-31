import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { logout } from "@/app/actions";
import { createClass } from "./actions";
import { addStudent } from "./actions"
import { connection } from "next/server";
import { getClasses } from "@/lib/classes";
import { addVideo } from "./actions";
import { ClassList, StudentList, VideoList } from "./Lists";
import { SearchableSelect } from "./SearchableSelect";


async function TeacherContent() {
  await connection();
  await requireRole("teacher");

  const classes = await getClasses();
  const classOptions = (classes ?? []).map((classRow) => ({
    value: String(classRow.class_id),
    label: `${classRow.class_name} (ID: ${classRow.class_id})`,
    searchText: `${classRow.class_name} ${classRow.class_id}`,
  }));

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

      <ClassList />

      <hr />
      <h2>2. Add a student</h2>
      <form action={addStudent}>
        <p><label>Full name: <input name="name" /></label></p>
        <p><label>Username (for login): <input name="username" /></label></p>
        <p><label>Password: <input name="password" type="password" /></label></p>
        <p><label>Phone (optional): <input name="phone" type="tel" autoComplete="tel" /></label></p>
        <p><label>Email (optional): <input name="email" type="email" autoComplete="email" /></label></p>
        <label>
          Initial class:
          <SearchableSelect
            name="classId"
            label="Initial class"
            placeholder="Choose a class"
            searchPlaceholder="Search classes by name or class ID"
            options={classOptions}
            required
          />
        </label>
        <button type="submit">Add student</button>
      </form>

      <h3>Student list</h3>
      <StudentList/>

      <hr />
      <h2>3. Add a lesson video</h2>
      <form action={addVideo}>
        <label>
          Class:
          <SearchableSelect
            name="classId"
            label="Video class"
            placeholder="Choose a class"
            searchPlaceholder="Search classes by name or class ID"
            options={classOptions}
            required
          />
        </label>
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