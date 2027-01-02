import { Suspense } from "react";
import { connection } from "next/server";
import { LogoutButton } from "@/app/LogoutButton";
import { getLives, liveDate } from "@/lib/lives";
import { requireRole } from "@/lib/auth";
import { getStudentMarks, type StudentMark } from "@/lib/student-marks";
import { getStudentName, getStudentVideos } from "@/lib/student-videos";
import { MonthSelector } from "./MonthSelector";
import { StudentTabs } from "./StudentTabs";
import { ChangePassword } from "./ChangePassword";

function MarksClass({
  classId,
  className,
  marks,
}: {
  classId: number;
  className: string;
  marks: StudentMark[];
}) {
  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-white">
      <h3 className="border-b border-line bg-[#fff6f7] px-4 py-3.5 text-base font-bold sm:px-5">
        {className} (ID: {classId})
      </h3>
      <div className="grid gap-4 px-4 py-4 sm:grid-cols-2 sm:gap-8 sm:px-5">
        {(["paper", "exam"] as const).map((type) => {
          const typeMarks = marks.filter((mark) => mark.assessment_type === type);
          const title = type === "paper" ? "Papers" : "Exams";

          return (
            <section key={type} aria-labelledby={`marks-${classId}-${type}`}>
              <h4
                id={`marks-${classId}-${type}`}
                className="mb-2 text-sm font-extrabold text-accent"
              >
                {title}
              </h4>
              {typeMarks.length > 0 ? (
                <ul className="grid gap-3">
                  {typeMarks.map((mark) => (
                    <li key={mark.id}>
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span>{mark.assessment_name}</span>
                        <span className="shrink-0 font-extrabold tabular-nums">
                          {mark.score}
                          <span className="font-medium text-muted"> / 100</span>
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`${mark.assessment_name} score`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={mark.score}
                        className="mt-2 h-1.5 overflow-hidden rounded-full bg-soft"
                      >
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{ width: `${mark.score}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">No {title.toLowerCase()} recorded.</p>
              )}
            </section>
          );
        })}
      </div>
    </article>
  );
}

async function StudentContent() {
  await connection();
  await requireRole("student");
  const [videos, marks, studentName, lives] = await Promise.all([
    getStudentVideos(),
    getStudentMarks(),
    getStudentName(),
    getLives("student"),
  ]);
  const marksByClass = new Map<number, StudentMark[]>();

  for (const mark of marks) {
    const classMarks = marksByClass.get(mark.class_id) ?? [];
    classMarks.push(mark);
    marksByClass.set(mark.class_id, classMarks);
  }

  return (
    <div className="portal-theme min-h-screen bg-paper text-ink">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex min-h-[72px] max-w-[1152px] items-center justify-between gap-3 px-5 sm:px-8">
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
                <path d="M12 6c-2.6-2.1-5.5-2.5-9-1.5v13c3.5-1 6.4-.6 9 1.5 2.6-2.1 5.5-2.5 9-1.5v-13c-3.5-1-6.4-1.5-9 1.5Z" />
                <path d="M12 6v13" />
              </svg>
            </span>
            <span className="text-[20px] leading-none font-extrabold tracking-[-0.045em]">
              Student portal
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ChangePassword />
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1152px] px-5 pt-6 pb-14 sm:px-8 sm:pt-8 sm:pb-20">
        <section
          aria-labelledby="welcome-heading"
          className="rounded-2xl border border-line bg-soft px-5 py-6 sm:px-8 sm:py-7"
        >
          <p className="text-sm font-extrabold tracking-[0.095em] text-accent uppercase">
            Student dashboard
          </p>
          <h1
            id="welcome-heading"
            className="mt-1.5 text-[32px] leading-[1.12] font-extrabold tracking-[-0.05em] sm:text-[42px]"
          >
            Welcome back, {studentName}!
          </h1>
          <p className="mt-2.5 text-sm leading-5 text-muted sm:text-base">
            Review lessons and assessment results for your classes.
          </p>
        </section>

        <section className="card mt-6">
          <h2 className="text-2xl font-extrabold">Live classes</h2>
          {lives.length === 0 && (
            <p className="text-sm text-muted">No upcoming live classes.</p>
          )}
          <ul className="grid max-h-80 gap-3 overflow-y-auto">
            {lives.map((live) => (
              <li
                key={live.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-3"
              >
                <div>
                  <p className="font-extrabold">{live.title}</p>
                  <p className="text-sm text-muted">
                    {live.classes?.class_name ?? "Class"} · {liveDate(live.starts_at)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(live.meeting_links?.length
                    ? live.meeting_links
                    : [{ label: "Join live class", url: live.link }]
                  ).map((meetingLink) => (
                    <a
                      key={`${meetingLink.label}:${meetingLink.url}`}
                      className="btn"
                      href={meetingLink.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {meetingLink.label}
                    </a>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <StudentTabs
          videos={<MonthSelector videos={videos} />}
          marks={
            <section aria-labelledby="marks-heading" className="card mt-6">
          <div className="flex items-start gap-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-soft text-accent">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-[22px] fill-none stroke-current"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="5" y="4" width="14" height="17" rx="2" />
                <path d="M9 8h6m-6 4h6m-6 4h3" />
              </svg>
            </span>
            <div>
              <h2
                id="marks-heading"
                className="text-[25px] leading-[1.15] font-extrabold tracking-[-0.035em] sm:text-[28px]"
              >
                My marks
              </h2>
              <p className="mt-1.5 text-sm leading-5 text-muted">
                See your paper and exam results by class.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4">
            {marksByClass.size > 0 ? (
              [...marksByClass].map(([classId, classMarks]) => (
                <MarksClass
                  key={classId}
                  classId={classId}
                  className={classMarks[0].class_name}
                  marks={classMarks}
                />
              ))
            ) : (
              <div className="grid justify-items-center gap-2 rounded-2xl border border-dashed border-line bg-white px-5 py-10 text-center">
                <span className="mb-1 grid size-11 place-items-center rounded-xl bg-soft text-accent">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="size-5 fill-none stroke-current"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="5" y="4" width="14" height="17" rx="2" />
                    <path d="M9 8h6m-6 4h6" />
                  </svg>
                </span>
                <p className="font-bold">No marks yet</p>
                <p className="text-sm text-muted">
                  Your paper and exam marks will appear here when recorded.
                </p>
              </div>
            )}
          </div>
            </section>
          }
        />
      </main>
    </div>
  );
}

export default function StudentPage() {
  return (
    <Suspense
      fallback={
        <main className="portal-theme min-h-screen bg-paper px-5 py-14 text-center text-sm font-bold text-accent">
          Loading your dashboard...
        </main>
      }
    >
      <StudentContent />
    </Suspense>
  );
}
