"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import type { LiveMeetingLink } from "@/lib/lives";
import { createClient } from "@/lib/supabase/server";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function positiveInteger(value: string, label: string) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new Error(`Choose a valid ${label}.`);
  }
  return parsed;
}

function readLive(formData: FormData) {
  const class_id = positiveInteger(text(formData, "classId"), "class");
  const title = text(formData, "title");
  const localTime = text(formData, "startsAt");
  const linksValue = text(formData, "links");
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(localTime);

  if (!title || title.length > 120) {
    throw new Error("Enter a live class name of at most 120 characters.");
  }
  if (!match) throw new Error("Choose the date and time.");
  const [, yearText, monthText, dayText, hourText, minuteText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (
    year < 1000 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonth ||
    hour > 23 ||
    minute > 59
  ) {
    throw new Error("Choose a valid date and time.");
  }
  let submittedLinks: unknown;
  try {
    submittedLinks = JSON.parse(linksValue);
  } catch {
    throw new Error("Add at least one valid meeting link.");
  }
  if (!Array.isArray(submittedLinks) || submittedLinks.length < 1 || submittedLinks.length > 10) {
    throw new Error("Add between 1 and 10 meeting links.");
  }

  const links: LiveMeetingLink[] = submittedLinks.map((value): LiveMeetingLink => {
    if (
      typeof value !== "object" ||
      value === null ||
      !("label" in value) ||
      !("url" in value) ||
      typeof value.label !== "string" ||
      typeof value.url !== "string"
    ) {
      throw new Error("Each meeting link needs a label and URL.");
    }
    const label = value.label.trim();
    const rawUrl = value.url.trim();
    if (!label || label.length > 60 || rawUrl.length > 2048 || !URL.canParse(rawUrl)) {
      throw new Error("Each meeting link needs a label and a valid HTTPS URL.");
    }
    const url = new URL(rawUrl);
    if (url.protocol !== "https:" || !url.hostname) {
      throw new Error("Meeting links must use HTTPS.");
    }
    return { label, url: url.toString() };
  });

  const startsAt = new Date(
    Date.UTC(year, month - 1, day, hour, minute) - 330 * 60 * 1000,
  ).toISOString();
  return {
    class_id,
    title,
    starts_at: startsAt,
    link: links[0].url,
    meeting_links: links,
  };
}

async function complete(
  query: PromiseLike<{
    data: { id: number }[] | null;
    error: { message: string } | null;
  }>,
) {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("The live class was not found.");
  revalidatePath("/teacher");
  revalidatePath("/student");
}

export async function addLive(formData: FormData) {
  await requireRole("teacher");
  const supabase = await createClient();
  await complete(
    supabase.from("live_classes").insert(readLive(formData)).select("id"),
  );
}

export async function updateLive(formData: FormData) {
  await requireRole("teacher");
  const id = positiveInteger(text(formData, "id"), "live class");
  const supabase = await createClient();
  await complete(
    supabase
      .from("live_classes")
      .update(readLive(formData))
      .eq("id", id)
      .select("id"),
  );
}

export async function deleteLive(formData: FormData) {
  await requireRole("teacher");
  const id = positiveInteger(text(formData, "id"), "live class");
  const supabase = await createClient();
  await complete(
    supabase.from("live_classes").delete().eq("id", id).select("id"),
  );
}
