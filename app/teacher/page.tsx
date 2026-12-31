import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { logout } from "@/app/actions";
import { requireRole } from "@/lib/auth";
import { getClasses } from "@/lib/classes";
import { getTeacherOverview } from "@/lib/teacher-overview";
import { addStudent, addVideo, createClass } from "./actions";
import {
  ClassList,
  ClassPaymentGroups,
  MarksList,
  StudentList,
  StudentPaymentsManager,
  VideoAccessFields,
  VideoList,
} from "./Lists";
import { TeacherOverview } from "./Overview";
import { SearchableSelect } from "./SearchableSelect";
import type { TeacherSection } from "./sections";
import { TeacherTabs } from "./TeacherTabs";

type TeacherSearchParams = {
  [key: string]: string | string[] | undefined;
};

const serverSections = [
  "Overview",
  "Classes",
  "Students",
  "Payments",
  "Videos",
  "Marks",
] as const;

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

function getSection(value: string): TeacherSection {
  return serverSections.find((section) => section === value) ?? "Overview";
}

async function TeacherContent({
  searchParams,
}: {
  searchParams: Promise<TeacherSearchParams>;
}) {
  await connection();
  await requireRole("teacher");

  const params = await searchParams;
  const [classes, overview] = await Promise.all([getClasses(), getTeacherOverview()]);
  const paymentStudentId = singleParam(params.paymentStudentId);
  const paymentMonth = singleParam(params.paymentMonth) || currentSriLankaMonth();
  const groupClassId = singleParam(params.groupClassId);
  const groupMonth = singleParam(params.groupMonth) || currentSriLankaMonth();
  const initialSection = getSection(singleParam(params.tab));
  const classOptions = classes.map((classRow) => ({
    value: String(classRow.class_id),
    label: `${classRow.class_name} (ID: ${classRow.class_id})`,
    searchText: `${classRow.class_name} ${classRow.class_id}`,
  }));

  const panels: Record<TeacherSection, ReactNode> = {
    Overview: <TeacherOverview data={overview} />,
    Classes: (
      <>
        <section className="mb-6">
          <p className="mb-2 text-sm font-extrabold tracking-[0.09em] text-accent uppercase">
            Teacher dashboard
          </p>
          <h1 className="text-[34px] leading-[1.1] font-extrabold tracking-[-0.05em] sm:text-[42px]">
            Classes
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
            Create and manage the classes you teach.
          </p>
        </section>
        <form action={createClass} className="mb-5 grid gap-3 rounded-2xl border border-line bg-white p-4 sm:grid-cols-[1fr_auto] sm:items-end sm:p-5">
          <label className="grid gap-1.5 text-sm font-extrabold">
            Class name
            <input
              name="className"
              placeholder="Class name"
              required
              className="min-h-11 w-full rounded-[10px] border border-line bg-white px-3 py-2 text-sm font-normal text-ink"
            />
          </label>
          <button
            type="submit"
            className="min-h-11 cursor-pointer rounded-[10px] bg-accent px-4 text-sm font-extrabold text-white hover:bg-[#193f2c]"
          >
            Create a class
          </button>
        </form>
        <ClassList />
      </>
    ),
    Students: (
      <>
        <section className="mb-6">
          <p className="mb-2 text-sm font-extrabold tracking-[0.09em] text-accent uppercase">
            Teacher dashboard
          </p>
          <h1 className="text-[34px] leading-[1.1] font-extrabold tracking-[-0.05em] sm:text-[42px]">
            Students
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
            Find students and manage their accounts and classes.
          </p>
        </section>
        <form action={addStudent} className="mb-5 grid gap-4 rounded-2xl border border-line bg-white p-4 sm:p-5">
          <label className="grid gap-1.5 text-sm font-extrabold">
            Full name
            <input name="name" required className="min-h-11 rounded-[10px] border border-line px-3 text-sm font-normal" />
          </label>
          <label className="grid gap-1.5 text-sm font-extrabold">
            Username (for login)
            <input name="username" required className="min-h-11 rounded-[10px] border border-line px-3 text-sm font-normal" />
          </label>
          <label className="grid gap-1.5 text-sm font-extrabold">
            Password
            <input name="password" type="password" minLength={8} required className="min-h-11 rounded-[10px] border border-line px-3 text-sm font-normal" />
          </label>
          <label className="grid gap-1.5 text-sm font-extrabold">
            Phone (optional)
            <input name="phone" type="tel" autoComplete="tel" className="min-h-11 rounded-[10px] border border-line px-3 text-sm font-normal" />
          </label>
          <label className="grid gap-1.5 text-sm font-extrabold">
            Email (optional)
            <input name="email" type="email" autoComplete="email" className="min-h-11 rounded-[10px] border border-line px-3 text-sm font-normal" />
          </label>
          <label className="grid gap-1.5 text-sm font-extrabold">
            Initial class
            <SearchableSelect
              name="classId"
              label="Initial class"
              placeholder="Choose a class"
              searchPlaceholder="Search classes by name or class ID"
              options={classOptions}
              required
            />
          </label>
          <button
            type="submit"
            className="min-h-11 cursor-pointer rounded-[10px] bg-accent px-4 text-sm font-extrabold text-white hover:bg-[#193f2c]"
          >
            Add student
          </button>
        </form>
        <StudentList />
      </>
    ),
    Payments: (
      <>
        <section className="mb-6">
          <p className="mb-2 text-sm font-extrabold tracking-[0.09em] text-accent uppercase">
            Teacher dashboard
          </p>
          <h1 className="text-[34px] leading-[1.1] font-extrabold tracking-[-0.05em] sm:text-[42px]">
            Payments
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
            Record class payments or review groups for a selected month.
          </p>
        </section>
        <form method="get" action="/teacher" className="mb-5 grid gap-4 rounded-2xl border border-line bg-white p-4 sm:grid-cols-2 sm:p-5">
          <input type="hidden" name="tab" value="Payments" />
          {groupClassId && <input type="hidden" name="groupClassId" value={groupClassId} />}
          <input type="hidden" name="groupMonth" value={groupMonth} />
          <label className="grid gap-1.5 text-sm font-extrabold">
            Student ID
            <input
              type="number"
              name="paymentStudentId"
              min={1}
              step={1}
              defaultValue={paymentStudentId}
              required
              className="min-h-11 rounded-[10px] border border-line px-3 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1.5 text-sm font-extrabold">
            Month
            <input
              type="month"
              name="paymentMonth"
              defaultValue={paymentMonth}
              required
              className="min-h-11 rounded-[10px] border border-line px-3 text-sm font-normal"
            />
          </label>
          <button className="min-h-11 w-fit cursor-pointer rounded-[10px] bg-accent px-4 text-sm font-extrabold text-white hover:bg-[#193f2c]">
            Find student
          </button>
        </form>
        {paymentStudentId && (
          /^\d+$/.test(paymentStudentId) &&
          Number.isSafeInteger(Number(paymentStudentId)) &&
          Number(paymentStudentId) > 0 &&
          /^\d{4}-(0[1-9]|1[0-2])$/.test(paymentMonth)
            ? <StudentPaymentsManager studentId={paymentStudentId} month={paymentMonth} />
            : <p role="alert" className="text-sm font-bold text-[#843c31]">Enter a valid student ID and month.</p>
        )}

        <h2 className="mb-4 mt-8 text-xl font-extrabold tracking-[-0.035em]">Student groups for a class</h2>
        <form method="get" action="/teacher" className="mb-5 grid gap-4 rounded-2xl border border-line bg-white p-4 sm:grid-cols-2 sm:p-5">
          <input type="hidden" name="tab" value="Payments" />
          {paymentStudentId && <input type="hidden" name="paymentStudentId" value={paymentStudentId} />}
          <input type="hidden" name="paymentMonth" value={paymentMonth} />
          <label className="grid gap-1.5 text-sm font-extrabold">
            Class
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
          <label className="grid gap-1.5 text-sm font-extrabold">
            Month
            <input
              type="month"
              name="groupMonth"
              defaultValue={groupMonth}
              required
              className="min-h-11 rounded-[10px] border border-line px-3 text-sm font-normal"
            />
          </label>
          <button className="min-h-11 w-fit cursor-pointer rounded-[10px] bg-accent px-4 text-sm font-extrabold text-white hover:bg-[#193f2c]">
            Show payment groups
          </button>
        </form>
        {groupClassId && (
          /^\d+$/.test(groupClassId) &&
          Number.isSafeInteger(Number(groupClassId)) &&
          Number(groupClassId) > 0 &&
          /^\d{4}-(0[1-9]|1[0-2])$/.test(groupMonth)
            ? <ClassPaymentGroups classId={groupClassId} month={groupMonth} />
            : <p role="alert" className="text-sm font-bold text-[#843c31]">Choose a valid class and month.</p>
        )}
      </>
    ),
    Videos: (
      <>
        <section className="mb-6">
          <p className="mb-2 text-sm font-extrabold tracking-[0.09em] text-accent uppercase">
            Teacher dashboard
          </p>
          <h1 className="text-[34px] leading-[1.1] font-extrabold tracking-[-0.05em] sm:text-[42px]">
            Videos
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
            Manage lesson videos and choose which groups can watch.
          </p>
        </section>
        <form action={addVideo} className="mb-5 grid gap-4 rounded-2xl border border-line bg-white p-4 sm:p-5">
          <label className="grid gap-1.5 text-sm font-extrabold">
            Class
            <SearchableSelect
              name="classId"
              label="Video class"
              placeholder="Choose a class"
              searchPlaceholder="Search classes by name or class ID"
              options={classOptions}
              required
            />
          </label>
          <label className="grid gap-1.5 text-sm font-extrabold">
            Month
            <input name="month" type="month" required className="min-h-11 rounded-[10px] border border-line px-3 text-sm font-normal" />
          </label>
          <label className="grid gap-1.5 text-sm font-extrabold">
            Lesson name
            <input name="lessonName" required className="min-h-11 rounded-[10px] border border-line px-3 text-sm font-normal" />
          </label>
          <label className="grid gap-1.5 text-sm font-extrabold">
            YouTube link
            <input name="link" type="url" required className="min-h-11 rounded-[10px] border border-line px-3 text-sm font-normal" />
          </label>
          <VideoAccessFields
            allowPaid={true}
            allowLate={false}
            allowUnpaid={false}
            allowFreeCard={true}
          />
          <button type="submit" className="min-h-11 w-fit cursor-pointer rounded-[10px] bg-accent px-4 text-sm font-extrabold text-white hover:bg-[#193f2c]">
            Add video
          </button>
        </form>
        <VideoList />
      </>
    ),
    Marks: (
      <>
        <section className="mb-6">
          <p className="mb-2 text-sm font-extrabold tracking-[0.09em] text-accent uppercase">
            Teacher dashboard
          </p>
          <h1 className="text-[34px] leading-[1.1] font-extrabold tracking-[-0.05em] sm:text-[42px]">
            Marks
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
            Record paper and exam scores for your students.
          </p>
        </section>
        <MarksList />
      </>
    ),
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="relative z-10 border-b border-line bg-white">
        <div className="mx-auto flex min-h-[72px] max-w-[1600px] items-center justify-between gap-2 px-5 sm:px-8">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-[10px] bg-accent text-white">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-[21px] fill-none stroke-current"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 6c-2.6-2.1-5.5-2.5-9-1.5v13c3.5-1 6.4-.6 9 1.5 2.6-2.1 5.5-2.5 9-1.5v-13c-3.5-1-6.4-1.5-9 1.5ZM12 6v13" />
              </svg>
            </span>
            <span className="text-[22px] leading-none font-extrabold tracking-[-0.055em]">
              ODworks
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden text-sm font-bold text-muted sm:inline">
              Teacher workspace
            </span>
            <form action={logout}>
              <button
                type="submit"
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[10px] border border-line bg-white px-3.5 text-sm font-extrabold text-accent hover:bg-soft"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-[17px] fill-none stroke-current"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M10 17v3H4V4h6v3M9 12h12m-4-4 4 4-4 4" />
                </svg>
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>
      <TeacherTabs key={initialSection} initialSection={initialSection} panels={panels} />
    </div>
  );
}

export default function Teacher({ searchParams }: PageProps<"/teacher">) {
  return (
    <Suspense fallback={<p className="bg-paper px-5 py-14 text-center text-sm font-bold text-accent">Loading teacher workspace...</p>}>
      <TeacherContent searchParams={searchParams} />
    </Suspense>
  );
}
