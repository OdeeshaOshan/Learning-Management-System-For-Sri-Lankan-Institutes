export const teacherSections = [
  "Overview",
  "Classes",
  "Students",
  "Payments",
  "Videos",
  "Live",
  "Marks",
] as const;

export type TeacherSection = (typeof teacherSections)[number];
