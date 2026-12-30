import { Suspense } from "react";
import { requireRole } from "@/lib/auth";

async function AdminContent() {
  await requireRole("admin");
  return <h1 className="p-8 text-2xl">Admin</h1>;
}

export default function Admin() {
  return (
    <Suspense fallback={<p className="p-8">Loading...</p>}>
      <AdminContent />
    </Suspense>
  );
}