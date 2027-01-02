"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { readDetails } from "@/lib/student-details";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export type Result = { ok: boolean; message: string } | null;
const DOMAIN = "@odworks.example.com";

export async function manageAccount(_previous: Result, formData: FormData): Promise<Result> {
  try {
    const me = await requireRole("admin");
    const text = (key: string) => String(formData.get(key) ?? "").trim();
    const admin = createAdminClient();
    const operation = text("op");
    const id = text("id");
    const username = text("username").toLowerCase();
    const password = String(formData.get("password") ?? "");
    const role = text("role");

    const checkUsername = () => {
      if (!/^[a-z0-9._]+$/.test(username)) {
        throw new Error("Username: small letters, numbers, . or _ only.");
      }
    };
    const checkPassword = () => {
      if (password.length < 8) throw new Error("Password needs 8 or more characters.");
    };
    const must = (error: { message: string } | null) => {
      if (error) throw new Error(error.message);
    };

    if (operation === "create") {
      const name = text("name");
      checkUsername();
      checkPassword();
      if (!name || !["admin", "teacher", "student"].includes(role)) {
        throw new Error("Enter a name and choose a role.");
      }
      const studentCode = role === "student" ? text("studentCode").toUpperCase() : "";
      const details = role === "student" ? readDetails(formData) : {};
      if (role === "student") {
        if (formData.get("consent") !== "yes") throw new Error("Confirm agreement to the terms.");
        if (!/^[A-Z0-9/_-]{1,20}$/.test(studentCode)) {
          throw new Error("Enter a valid student ID.");
        }
      }

      const { data, error } = await admin.auth.admin.createUser({
        email: username + DOMAIN,
        password,
        email_confirm: true,
      });
      if (error || !data.user) {
        throw new Error(error?.code === "email_exists" ? "That username is taken." : error?.message);
      }

      const userId = data.user.id;
      try {
        must((await admin.from("profiles").insert({ id: userId, username, role })).error);
        const insertedUser = await admin.from("users").insert({
          user_id: userId,
          name,
          student_code: role === "student" ? studentCode : null,
          ...details,
          ...(role === "student" && { terms_accepted_at: new Date().toISOString() }),
        });
        if (insertedUser.error?.code === "23505") {
          throw new Error("That student ID or NIC is already used.");
        }
        must(insertedUser.error);
      } catch (error) {
        await admin.from("users").delete().eq("user_id", userId);
        await admin.auth.admin.deleteUser(userId);
        throw error;
      }
    } else {
      const target = await admin.from("profiles").select("role, username").eq("id", id).single();
      if (!target.data) throw new Error("Account not found.");

      if (operation === "password") {
        checkPassword();
        must((await admin.auth.admin.updateUserById(id, { password })).error);
      } else if (operation === "details") {
        if (target.data.role !== "student") throw new Error("Only students have these details.");
        must((await admin.from("users").update(readDetails(formData)).eq("user_id", id)).error);
      } else if (operation === "username") {
        checkUsername();
        must((await admin.auth.admin.updateUserById(id, {
          email: username + DOMAIN,
          email_confirm: true,
        })).error);
        const { error } = await admin.from("profiles").update({ username }).eq("id", id);
        if (error) {
          await admin.auth.admin.updateUserById(id, {
            email: target.data.username + DOMAIN,
            email_confirm: true,
          });
          throw new Error(error.message);
        }
      } else if (operation === "role") {
        if (id === me.id) throw new Error("You can’t change your own role.");
        if (target.data.role === "student" || !["admin", "teacher"].includes(role)) {
          throw new Error("Only teacher and admin roles can be swapped.");
        }
        must((await admin.from("profiles").update({ role }).eq("id", id)).error);
      } else if (operation === "delete") {
        if (id === me.id) throw new Error("You can’t delete your own account.");
        if (text("confirmation") !== "delete") {
          throw new Error("Confirm account deletion before continuing.");
        }
        must((await admin.from("users").delete().eq("user_id", id)).error);
        must((await admin.auth.admin.deleteUser(id)).error);
      } else {
        throw new Error("Unknown action.");
      }
    }

    revalidatePath("/admin");
    revalidatePath("/teacher");
    return { ok: true, message: "Saved." };
  } catch (error) {
    unstable_rethrow(error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Something went wrong.",
    };
  }
}
