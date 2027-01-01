"use server";

import { unstable_rethrow } from "next/navigation";
import { requireRole } from "@/lib/auth";
import * as create from "./actions";
import * as manage from "./manage";
import * as live from "./live";

const actions = { ...create, ...manage, ...live };
export type ActionName = keyof typeof actions;
export type Result = { ok: boolean; message: string } | null;

export async function run(
  name: ActionName,
  _previous: Result,
  formData: FormData,
): Promise<Result> {
  await requireRole("teacher");
  try {
    if (!Object.hasOwn(actions, name)) throw new Error("Unknown action.");
    await actions[name](formData);
    return { ok: true, message: "Saved." };
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
    };
  }
}
