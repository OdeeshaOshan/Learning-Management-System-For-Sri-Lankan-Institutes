import { Suspense } from "react";
import { connection } from "next/server";
import { LogoutButton } from "@/app/LogoutButton";
import { Skeleton } from "@/app/Skeleton";
import { StudentFields } from "@/app/StudentFields";
import { DETAIL_COLUMNS, type Details } from "@/lib/student-details";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { SearchList } from "@/app/teacher/ui";
import { AccountForm } from "./AccountForm";

const field = (label: string, name: string, type = "text", required = true) => (
  <label className="label">{label}<input className="field" name={name} type={type} required={required} autoComplete={type === "password" ? "new-password" : "off"} /></label>
);

const hidden = (op: string, id: string) => (<><input type="hidden" name="op" value={op} /><input type="hidden" name="id" value={id} /></>);

async function AdminContent() {
  await connection();
  const me = await requireRole("admin");
  const admin = createAdminClient();
  const [profiles, people] = await Promise.all([
    admin.from("profiles").select("id, username, role").order("role").order("username"),
    admin.from("users").select(`user_id, name, phone, email, ${DETAIL_COLUMNS}`),
  ]);
  if (profiles.error || people.error) throw new Error("Could not load accounts.");
  const rows = people.data as unknown as (Partial<Details> & { user_id: string; name: string })[];
  const byId = new Map(rows.map((person) => [person.user_id, person]));
  const staffAccounts = profiles.data
    .filter((account) => account.role === "admin" || account.role === "teacher")
    .sort((a, b) => {
      const roleOrder = (role: string) => role === "admin" ? 0 : 1;
      return roleOrder(a.role) - roleOrder(b.role) || a.username.localeCompare(b.username);
    });
  const studentAccounts = profiles.data
    .filter((account) => account.role === "student")
    .sort((a, b) => a.username.localeCompare(b.username));
  const accountItems = (accounts: typeof profiles.data) => accounts.map((account) => {
    const name = byId.get(account.id)?.name ?? account.username;
    return {
      id: account.id,
      text: `${name} ${account.username} ${account.role}`,
      node: (
        <div className="grid gap-3">
          <p className="font-extrabold">{name} <span className="font-normal text-muted">@{account.username} · {account.role}{account.id === me.id ? " · you" : ""}</span></p>
          <details>
            <summary className="cursor-pointer text-sm font-bold text-accent">Manage</summary>
            <div className="mt-3 grid gap-5">
              <AccountForm submit="Reset password">{hidden("password", account.id)}{field("New password", "password", "password")}</AccountForm>
              {account.role === "student" && (
                <AccountForm submit="Save details">
                  {hidden("details", account.id)}
                  <StudentFields d={byId.get(account.id)} />
                </AccountForm>
              )}
              <AccountForm submit="Change username">{hidden("username", account.id)}{field("New username", "username")}</AccountForm>
              {account.id !== me.id && account.role !== "student" && (
                <AccountForm submit="Change role">
                  {hidden("role", account.id)}
                  <label className="label">Role<select className="field" name="role" defaultValue={account.role}><option value="teacher">Teacher</option><option value="admin">Admin</option></select></label>
                </AccountForm>
              )}
              {account.id !== me.id && (
                <AccountForm submit="Delete account" danger>
                  {hidden("delete", account.id)}
                  <input type="hidden" name="confirmation" value="delete" />
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" required /> Yes, permanently delete @{account.username} and their records</label>
                </AccountForm>
              )}
            </div>
          </details>
        </div>
      ),
    };
  });

  return (
    <main className="mx-auto grid w-full max-w-3xl gap-5 bg-white px-4 py-8 text-ink">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Accounts</h1>
        <LogoutButton />
      </div>

      <section className="card">
        <h2 className="text-xl font-extrabold">Create an account</h2>
        <AccountForm submit="Create account">
          <input type="hidden" name="op" value="create" />
          <label className="label">Role<select className="field" name="role" defaultValue="teacher"><option value="teacher">Teacher</option><option value="admin">Admin</option></select></label>
          {field("Full name", "name")}
          {field("Username", "username")}
          {field("Password", "password", "password")}
        </AccountForm>
      </section>

      <details className="card">
        <summary className="cursor-pointer text-xl font-extrabold">Create a student</summary>
        <AccountForm submit="Create student">
          <input type="hidden" name="op" value="create" />
          <input type="hidden" name="role" value="student" />
          {field("Full name", "name")}
          {field("Username", "username")}
          {field("Password", "password", "password")}
          {field("Student ID", "studentCode")}
          <StudentFields />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="consent" value="yes" required />
            Agreed to the{" "}
            <a className="underline" href="/terms.html" target="_blank" rel="noreferrer">terms</a>
          </label>
        </AccountForm>
      </details>

      <section className="card">
        <h2 className="text-xl font-extrabold">Admins and teachers ({staffAccounts.length})</h2>
        <SearchList
          placeholder="Search admins and teachers"
          empty="No admin or teacher accounts."
          items={accountItems(staffAccounts)}
        />
      </section>

      <section className="card">
        <h2 className="text-xl font-extrabold">Students ({studentAccounts.length})</h2>
        <SearchList
          placeholder="Search student accounts"
          empty="No student accounts."
          items={accountItems(studentAccounts)}
        />
      </section>
    </main>
  );
}

export default function Admin() {
  return (
    <Suspense fallback={<Skeleton message="Loading accounts…" />}>
      <AdminContent />
    </Suspense>
  );
}
