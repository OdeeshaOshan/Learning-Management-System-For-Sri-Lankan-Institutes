import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { logout } from "@/app/actions";
import { Skeleton } from "@/app/Skeleton";
import { requireRole } from "@/lib/auth";
import { getClasses } from "@/lib/classes";
import { getTeacherOverview } from "@/lib/teacher-overview";
import {
  ClassList,
  ClassPaymentGroups,
  MarksList,
  MonthField,
  PaymentList,
  StudentList,
  StudentPaymentsManager,
  VideoAccessFields,
  VideoList,
} from "./Lists";
import { TeacherOverview } from "./Overview";
import { SearchableSelect } from "./SearchableSelect";
import type { TeacherSection } from "./sections";
import { TeacherTabs } from "./TeacherTabs";
import { ActionForm } from "./ui";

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
  const paymentMonth = singleParam(params.paymentMonth).match(/^\d{4}-(0[1-9]|1[0-2])$/)?.[0] ?? currentSriLankaMonth();
  const paymentStudentId = singleParam(params.paymentStudentId);
  const groupClassId = singleParam(params.groupClassId);
  const groupMonth = singleParam(params.groupMonth).match(/^\d{4}-(0[1-9]|1[0-2])$/)?.[0] ?? paymentMonth;
  const initialSection = getSection(singleParam(params.tab));
  const classOptions = classes.map((c) => ({ value: String(c.class_id), label: `${c.class_name} (ID: ${c.class_id})` }));
  const classPicker = (multiple?: boolean) => (
    <SearchableSelect name="classId" label={multiple ? "Initial classes" : "Class"} searchPlaceholder="Search by class name or ID" options={classOptions} multiple={multiple} required={!multiple} />
  );
  const section = (title: string, children: ReactNode) => (
    <div className="grid gap-5">
      <h1 className="text-[34px] leading-tight font-extrabold tracking-[-0.05em]">{title}</h1>
      {children}
    </div>
  );
  const input = (label: string, name: string, type = "text", required = true) => (
    <label className="label">{label}<input className="field" name={name} type={type} required={required} minLength={type === "password" ? 8 : undefined} /></label>
  );

  const panels: Record<TeacherSection, ReactNode> = {
    Overview: <TeacherOverview data={overview} />,
    Classes: section("Classes", <>
      <ActionForm name="createClass" submit="Create class" reset className="card">{input("Class name", "className")}</ActionForm>
      <ClassList />
    </>),
    Students: section("Students", <>
      <ActionForm name="addStudent" submit="Add student" reset className="card">
        {input("Full name", "name")}
        {input("Username (for login)", "username")}
        {input("Password", "password", "password")}
        {input("Phone (optional)", "phone", "tel", false)}
        {input("Email (optional)", "email", "email", false)}
        {classPicker(true)}
      </ActionForm>
      <StudentList />
    </>),
    Payments: section("Payments", <>
      <form method="get" action="/teacher" className="card">
        <input type="hidden" name="tab" value="Payments" />
        <label className="label">Month<input className="field" type="month" name="paymentMonth" defaultValue={paymentMonth} required /></label>
        <button className="btn">Show month</button>
      </form>
      <PaymentList month={paymentMonth} />
      <section className="grid gap-4">
        <h2 className="text-2xl font-extrabold">Find a student by ID</h2>
        <form method="get" action="/teacher" className="card">
          <input type="hidden" name="tab" value="Payments" />
          <input type="hidden" name="paymentMonth" value={paymentMonth} />
          <input type="hidden" name="groupClassId" value={groupClassId} />
          <input type="hidden" name="groupMonth" value={groupMonth} />
          <label className="label">
            Student ID
            <input
              className="field"
              name="paymentStudentId"
              type="number"
              min={1}
              step={1}
              defaultValue={paymentStudentId}
              required
            />
          </label>
          <button className="btn">Find student</button>
        </form>
        {paymentStudentId && /^\d+$/.test(paymentStudentId) && Number(paymentStudentId) > 0 ? (
          <StudentPaymentsManager studentId={paymentStudentId} month={paymentMonth} />
        ) : paymentStudentId ? (
          <p role="alert" className="rounded-xl bg-[#faece8] p-3 text-sm font-bold text-[#843c31]">
            Enter a valid student ID.
          </p>
        ) : null}
      </section>
      <section className="grid gap-4">
        <h2 className="text-2xl font-extrabold">Class payment groups</h2>
        <form method="get" action="/teacher" className="card">
          <input type="hidden" name="tab" value="Payments" />
          <input type="hidden" name="paymentMonth" value={paymentMonth} />
          <input type="hidden" name="paymentStudentId" value={paymentStudentId} />
          <SearchableSelect
            name="groupClassId"
            label="Class"
            searchPlaceholder="Search by class name or ID"
            options={classOptions}
            defaultValue={groupClassId}
            required
          />
          <label className="label">
            Month
            <input className="field" type="month" name="groupMonth" defaultValue={groupMonth} required />
          </label>
          <button className="btn">Show class groups</button>
        </form>
        {groupClassId && /^\d+$/.test(groupClassId) && Number(groupClassId) > 0 ? (
          <ClassPaymentGroups classId={groupClassId} month={groupMonth} />
        ) : groupClassId ? (
          <p role="alert" className="rounded-xl bg-[#faece8] p-3 text-sm font-bold text-[#843c31]">
            Select a valid class.
          </p>
        ) : null}
      </section>
    </>),
    Videos: section("Videos", <>
      <ActionForm name="addVideo" submit="Add video" reset className="card">
        {classPicker()}
        <MonthField />
        {input("Lesson name", "lessonName")}
        {input("YouTube link", "link", "url")}
        <VideoAccessFields />
      </ActionForm>
      <VideoList />
    </>),
    Marks: section("Marks", <MarksList />),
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
    <Suspense fallback={<Skeleton message="Loading your workspace…" />}>
      <TeacherContent searchParams={searchParams} />
    </Suspense>
  );
}
