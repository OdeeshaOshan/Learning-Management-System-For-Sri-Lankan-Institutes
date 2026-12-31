import { Suspense } from "react";
import { connection } from "next/server";
import { requireRole } from "@/lib/auth";
import { getStudentVideos } from "@/lib/student-videos";
import { YouTubePlayer } from "./YouTubePlayer";

async function StudentContent() {
  await connection();
  await requireRole("student");
  const videos = await getStudentVideos();
  const videosByMonth = new Map<string, typeof videos>();

  for (const video of videos) {
    const monthVideos = videosByMonth.get(video.month) ?? [];
    monthVideos.push(video);
    videosByMonth.set(video.month, monthVideos);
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