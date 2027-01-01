"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { teacherSections, type TeacherSection } from "./sections";
type SectionIcon = "grid" | "layers" | "users" | "wallet" | "video" | "marks";

const sectionIcons: Record<SectionIcon, string> = {
  grid: "M3.5 3.5h6v6h-6zM14.5 3.5h6v6h-6zM3.5 14.5h6v6h-6zM14.5 14.5h6v6h-6z",
  layers: "m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5",
  users: "M15.5 21v-2a4 4 0 0 0-4-4h-5a4 4 0 0 0-4 4v2m19 0v-2a4 4 0 0 0-3-3.87M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm7 0a4 4 0 0 1 0 8",
  wallet: "M20 8V6a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V7m19 6h-5a1.5 1.5 0 0 0 0 3h5",
  video: "M6 4.5h12a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3ZM10 9l5 3-5 3z",
  marks: "M7 3.5h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2ZM9 8h6m-6 4h6m-6 4h3",
};

const sectionIconNames: Record<TeacherSection, SectionIcon> = {
  Overview: "grid",
  Classes: "layers",
  Students: "users",
  Payments: "wallet",
  Videos: "video",
  Live: "video",
  Marks: "marks",
};

function Icon({ name }: { name: SectionIcon }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-[18px] shrink-0 fill-none stroke-current"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={sectionIcons[name]} />
    </svg>
  );
}

function tabIndexFor(section: TeacherSection) {
  return teacherSections.indexOf(section);
}

export function TeacherTabs({
  initialSection,
  panels,
}: {
  initialSection: TeacherSection;
  panels: Record<TeacherSection, ReactNode>;
}) {
  const [selectedSection, setSelectedSection] = useState(initialSection);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    let nextIndex = tabIndexFor(selectedSection);
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (nextIndex + 1) % teacherSections.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (nextIndex - 1 + teacherSections.length) % teacherSections.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = teacherSections.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    const section = teacherSections[nextIndex];
    setSelectedSection(section);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div className="mx-auto grid min-h-[calc(100dvh-73px)] max-w-[1600px] md:grid-cols-[208px_minmax(0,1fr)] xl:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="sticky top-0 z-10 min-w-0 border-b border-line bg-white md:h-dvh md:self-start md:overflow-y-auto md:border-r md:border-b-0 md:px-4 md:py-7 xl:px-5">
        <p className="mb-3 hidden px-3 text-sm font-extrabold tracking-[0.08em] text-muted uppercase md:block">
          Workspace
        </p>
        <nav
          aria-label="Teacher sections"
          role="tablist"
          className="flex gap-1.5 overflow-x-auto px-5 py-2.5 md:flex-col md:overflow-visible md:p-0"
        >
          {teacherSections.map((section, index) => (
            <button
              key={section}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              type="button"
              id={`teacher-tab-${section.toLowerCase()}`}
              role="tab"
              aria-selected={selectedSection === section}
              aria-controls="teacher-tab-panel"
              tabIndex={selectedSection === section ? 0 : -1}
              className={`flex min-h-11 shrink-0 cursor-pointer items-center gap-2.5 rounded-[10px] px-3 text-left text-sm font-extrabold whitespace-nowrap ${
                selectedSection === section
                  ? "bg-accent text-white"
                  : "text-muted hover:bg-soft hover:text-accent"
              }`}
              onClick={() => setSelectedSection(section)}
              onKeyDown={onTabKeyDown}
            >
              <Icon name={sectionIconNames[section]} />
              {section}
            </button>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 px-5 pt-5 pb-12 text-ink sm:px-7 md:pt-8 xl:px-10">
        <div
          id="teacher-tab-panel"
          role="tabpanel"
          tabIndex={0}
          aria-labelledby={`teacher-tab-${selectedSection.toLowerCase()}`}
          className="min-w-0 outline-none"
        >
          {panels[selectedSection]}
        </div>
      </main>
    </div>
  );
}
