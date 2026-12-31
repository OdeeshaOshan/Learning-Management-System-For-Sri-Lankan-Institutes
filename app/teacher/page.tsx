import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { logout } from "@/app/actions";
import { createClass } from "./actions";
import { addStudent } from "./actions"
import { connection } from "next/server";
import { getClasses } from "@/lib/classes";
import { addVideo } from "./actions";
import {
  ClassList,
  ClassPaymentGroups,
  MarksList,
  StudentList,
  StudentPaymentsManager,
  VideoAccessFields,
  VideoList,
} from "./Lists";
import { SearchableSelect } from "./SearchableSelect";

type TeacherSearchParams = {
  [key: string]: string | string[] | undefined;
};

function singleParam(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

function currentSriLankaMonth() {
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

async function TeacherContent({
  searchParams,
}: {
  searchParams: Promise<TeacherSearchParams>;
}) {
  await connection();
  await requireRole("teacher");

  const classes = await getClasses();
  const params = await searchParams;
  const paymentStudentId = singleParam(params.paymentStudentId);
  const paymentMonth = singleParam(params.paymentMonth) || currentSriLankaMonth();
  const groupClassId = singleParam(params.groupClassId);
  const groupMonth = singleParam(params.groupMonth) || currentSriLankaMonth();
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
      <h2>Payments and video access</h2>
      <h3>Student payment status</h3>
      <form method="get" action="/teacher">
        {groupClassId && <input type="hidden" name="groupClassId" value={groupClassId} />}
        <input type="hidden" name="groupMonth" value={groupMonth} />
        <label>
          Student ID:{" "}
          <input
            type="number"
            name="paymentStudentId"
            min={1}
            step={1}
            defaultValue={paymentStudentId}
            required
          />
        </label>
        <label>
          Month:{" "}
          <input type="month" name="paymentMonth" defaultValue={paymentMonth} required />
        </label>
        <button>Find student</button>
      </form>
      {paymentStudentId && (
        /^\d+$/.test(paymentStudentId) &&
        Number.isSafeInteger(Number(paymentStudentId)) &&
        Number(paymentStudentId) > 0 &&
        /^\d{4}-(0[1-9]|1[0-2])$/.test(paymentMonth)
          ? <StudentPaymentsManager studentId={paymentStudentId} month={paymentMonth} />
          : <p>Enter a valid student ID and month.</p>
      )}

      <h3>Student groups for a class</h3>
      <form method="get" action="/teacher">
        {paymentStudentId && <input type="hidden" name="paymentStudentId" value={paymentStudentId} />}
        <input type="hidden" name="paymentMonth" value={paymentMonth} />
        <label>
          Class:
          <SearchableSelect
            name="groupClassId"
            label="Payment group class"
            placeholder="Choose a class"
            searchPlaceholder="Search classes by name or class ID"
            options={classOptions}
            defaultValue={groupClassId}
            required
          />
        </label>
        <label>
          Month:{" "}
          <input type="month" name="groupMonth" defaultValue={groupMonth} required />
        </label>
        <button>Show payment groups</button>
      </form>
      {groupClassId && (
        /^\d+$/.test(groupClassId) &&
        Number.isSafeInteger(Number(groupClassId)) &&
        Number(groupClassId) > 0 &&
        /^\d{4}-(0[1-9]|1[0-2])$/.test(groupMonth)
          ? <ClassPaymentGroups classId={groupClassId} month={groupMonth} />
          : <p>Choose a valid class and month.</p>
      )}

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
        <VideoAccessFields
          allowPaid={true}
          allowLate={false}
          allowUnpaid={false}
          allowFreeCard={true}
        />
        <button type="submit">Add video</button>
      </form>
      <VideoList/>

      <hr />
      <h2>4. Student marks</h2>
      <MarksList />
    </main>
  );
}

export default function Teacher({ searchParams }: PageProps<"/teacher">) {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <TeacherContent searchParams={searchParams} />
    </Suspense>
  );
}