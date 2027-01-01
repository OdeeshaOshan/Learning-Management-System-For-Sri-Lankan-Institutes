import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type LiveRole = "teacher" | "student";

export type LiveMeetingLink = {
  label: string;
  url: string;
};

export async function getLives(role: LiveRole) {
  await requireRole(role);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("live_classes")
    .select("id, class_id, title, starts_at, link, meeting_links, classes(class_name)")
    .order("starts_at");
  if (error) throw new Error(error.message);
  const lives = data as unknown as {
    id: number;
    class_id: number;
    title: string;
    starts_at: string;
    link: string;
    meeting_links: LiveMeetingLink[] | null;
    classes: { class_name: string } | null;
  }[];
  if (role === "student") {
    const cutoff = Date.now() - 3 * 60 * 60 * 1000;
    return lives.filter((live) => Date.parse(live.starts_at) > cutoff);
  }
  return lives;
}

export const liveDate = (value: string) =>
  new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Colombo",
  }).format(new Date(value));
