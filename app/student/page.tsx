import { Suspense } from "react";
import { connection } from "next/server";
import { requireRole } from "@/lib/auth";
import { getStudentVideos } from "@/lib/student-videos";
import { getStudentMarks } from "@/lib/student-marks";
import { YouTubePlayer } from "./YouTubePlayer";

async function StudentContent() {
  await connection();
  await requireRole("student");
  const [videos, marks] = await Promise.all([getStudentVideos(), getStudentMarks()]);
  const videosByMonth = new Map<string, typeof videos>();
  const marksByClass = new Map<number, typeof marks>();

  for (const video of videos) {
    const monthVideos = videosByMonth.get(video.month) ?? [];
    monthVideos.push(video);
    videosByMonth.set(video.month, monthVideos);
  }

  for (const mark of marks) {
    const classMarks = marksByClass.get(mark.class_id) ?? [];
    classMarks.push(mark);
    marksByClass.set(mark.class_id, classMarks);
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 text-ink sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-medium tracking-tight">My lessons</h1>

      {videosByMonth.size === 0 ? (
        <p className="mt-6 text-muted">No videos are available for your classes yet.</p>
      ) : (
        <div className="mt-8 space-y-10">
          {[...videosByMonth].map(([month, monthVideos]) => (
            <section key={month} aria-labelledby={`month-${month}`}>
              <h2 id={`month-${month}`} className="mb-4 font-display text-2xl font-medium">
                {month}
              </h2>
              <ul className="grid gap-6 sm:grid-cols-2">
                {monthVideos.map((video) => (
                  <li
                    key={video.id}
                    className="min-w-0 rounded-2xl border border-[#dbe2d6] bg-white p-4 shadow-sm"
                  >
                    <h3 className="mb-3 text-lg font-semibold">{video.lesson_name}</h3>
                    <YouTubePlayer link={video.link} title={video.lesson_name} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <section className="mt-12" aria-labelledby="student-marks-heading">
        <h2 id="student-marks-heading" className="font-display text-3xl font-medium">
          My marks
        </h2>
        {marksByClass.size === 0 ? (
          <p className="mt-4 text-muted">No marks have been added yet.</p>
        ) : (
          <div className="mt-6 space-y-8">
            {[...marksByClass].map(([classId, classMarks]) => (
              <section key={classId} aria-labelledby={`marks-class-${classId}`}>
                <h3 id={`marks-class-${classId}`} className="font-display text-xl font-medium">
                  {classMarks[0].class_name} (ID: {classId})
                </h3>
                <div className="mt-4 grid gap-6 sm:grid-cols-2">
                  {(["paper", "exam"] as const).map((type) => {
                    const typeMarks = classMarks.filter((mark) => mark.assessment_type === type);
                    if (typeMarks.length === 0) return null;

                    return (
                      <section key={type} aria-labelledby={`marks-${classId}-${type}`}>
                        <h4 id={`marks-${classId}-${type}`} className="mb-2 font-semibold capitalize">
                          {type === "paper" ? "Papers" : "Exams"}
                        </h4>
                        <ul className="space-y-2">
                          {typeMarks.map((mark) => (
                            <li
                              key={mark.id}
                              className="flex items-center justify-between gap-4 rounded-lg border border-[#dbe2d6] bg-white px-4 py-3"
                            >
                              <span>{mark.assessment_name}</span>
                              <strong className="shrink-0">{mark.score}/100</strong>
                            </li>
                          ))}
                        </ul>
                      </section>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default function StudentPage() {
  return (
    <Suspense fallback={<p>Loading lessons...</p>}>
      <StudentContent />
    </Suspense>
  );
}