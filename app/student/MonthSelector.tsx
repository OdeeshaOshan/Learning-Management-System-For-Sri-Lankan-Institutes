"use client";

import { useState } from "react";
import type { StudentVideo } from "@/lib/student-videos";
import { YouTubePlayer } from "./YouTubePlayer";

const monthFormatter = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function monthLabel(month: string) {
  return monthFormatter.format(new Date(`${month}-01T00:00:00Z`));
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="grid justify-items-center gap-2 rounded-2xl border border-dashed border-line bg-white px-5 py-10 text-center">
      <span className="mb-1 grid size-11 place-items-center rounded-xl bg-soft text-accent">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="14" rx="3" />
          <path d="m10 9 5 3-5 3z" />
        </svg>
      </span>
      <p className="font-bold">{title}</p>
      <p className="text-sm text-muted">{description}</p>
    </div>
  );
}

export function MonthSelector({ videos }: { videos: StudentVideo[] }) {
  const months = [...new Set(videos.map((video) => video.month))].sort((a, b) =>
    b.localeCompare(a),
  );
  const [selectedMonth, setSelectedMonth] = useState(months[0] ?? "all");
  const activeMonth =
    selectedMonth === "all" || months.includes(selectedMonth)
      ? selectedMonth
      : months[0] ?? "all";
  const visibleMonths = activeMonth === "all" ? months : [activeMonth];

  return (
    <section aria-labelledby="lessons-heading" className="mt-8 sm:mt-9">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="flex items-start gap-3.5">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-soft text-accent">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[22px] fill-none stroke-current" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4.5" width="18" height="15" rx="3" />
              <path d="m10 9 5 3-5 3z" />
            </svg>
          </span>
          <div>
            <h2 id="lessons-heading" className="text-[25px] leading-[1.15] font-extrabold tracking-[-0.035em] sm:text-[28px]">
              My lessons
            </h2>
            <p className="mt-1.5 text-sm leading-5 text-muted">
              Watch lessons for your enrolled classes.
            </p>
          </div>
        </div>

        <label className="relative w-full sm:w-auto">
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-accent">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px] fill-none stroke-current" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3.5" y="5.5" width="17" height="15" rx="2" />
              <path d="M7.5 3.5v4m9-4v4m-13 3h17" />
            </svg>
          </span>
          <select
            aria-label="Lesson month"
            value={activeMonth}
            onChange={(event) => setSelectedMonth(event.target.value)}
            className="h-11 w-full min-w-[174px] cursor-pointer appearance-none rounded-[10px] border border-line bg-white pr-9 pl-10 text-sm font-bold text-ink hover:bg-soft sm:w-auto"
          >
            {months.map((month) => (
              <option key={month} value={month}>{monthLabel(month)}</option>
            ))}
            <option value="all">All months</option>
          </select>
          <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-accent">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </label>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        {videos.length === 0 ? (
          <EmptyState
            title="No lessons yet"
            description="Lessons for your classes will appear here when they are available."
          />
        ) : (
          <div className="space-y-6">
            {visibleMonths.map((month) => {
              const monthVideos = videos.filter((video) => video.month === month);
              if (monthVideos.length === 0) return null;

              return (
                <div key={month}>
                  <h3 className="mb-3 text-base font-extrabold">{monthLabel(month)}</h3>
                  <ul className="grid gap-4 md:grid-cols-2 sm:gap-5">
                    {monthVideos.map((video) => (
                      <li
                        key={video.id}
                        className="min-w-0 rounded-2xl border border-line bg-white p-3 shadow-[0_2px_5px_#17271d05]"
                      >
                        <h4 className="px-1.5 pt-0.5 pb-3 text-base leading-6 font-bold sm:text-lg">
                          {video.lesson_name}
                        </h4>
                        <YouTubePlayer link={video.link} title={video.lesson_name} />
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
