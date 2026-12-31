export const teacherSections = [
  "Overview",
  "Classes",
  "Students",
  "Payments",
  "Videos",
  "Marks",
] as const;

export type TeacherSection = (typeof teacherSections)[number];
