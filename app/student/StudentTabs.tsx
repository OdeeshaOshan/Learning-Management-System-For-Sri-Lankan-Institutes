"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";

type StudentTab = "Videos" | "Marks";

export function StudentTabs({
  videos,
  marks,
}: {
  videos: ReactNode;
  marks: ReactNode;
}) {
  const [selectedTab, setSelectedTab] = useState<StudentTab>("Videos");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const tabs: StudentTab[] = ["Videos", "Marks"];

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const currentIndex = tabs.indexOf(selectedTab);
    let nextIndex: number;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    setSelectedTab(tabs[nextIndex]);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div className="mt-6">
      <div role="tablist" aria-label="Student content" className="flex gap-2 border-b border-line pb-3">
        {tabs.map((tab, index) => (
          <button
            key={tab}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            id={`student-tab-${tab.toLowerCase()}`}
            type="button"
            role="tab"
            aria-selected={selectedTab === tab}
            aria-controls={`student-panel-${tab.toLowerCase()}`}
            tabIndex={selectedTab === tab ? 0 : -1}
            className={selectedTab === tab ? "btn" : "btn-outline"}
            onClick={() => setSelectedTab(tab)}
            onKeyDown={onKeyDown}
          >
            {tab}
          </button>
        ))}
      </div>
      <div
        id="student-panel-videos"
        role="tabpanel"
        aria-labelledby="student-tab-videos"
        tabIndex={0}
        hidden={selectedTab !== "Videos"}
      >
        {videos}
      </div>
      <div
        id="student-panel-marks"
        role="tabpanel"
        aria-labelledby="student-tab-marks"
        tabIndex={0}
        hidden={selectedTab !== "Marks"}
      >
        {marks}
      </div>
    </div>
  );
}
