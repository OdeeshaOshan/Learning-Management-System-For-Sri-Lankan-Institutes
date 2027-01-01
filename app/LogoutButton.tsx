"use client";

import { useFormStatus } from "react-dom";
import { logout } from "./actions";

function LogoutSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button className="btn-outline gap-2" disabled={pending}>
      {pending && (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-line border-t-accent"
        />
      )}
      {pending ? "Logging out…" : "Log out"}
    </button>
  );
}

export function LogoutButton() {
  return (
    <form action={logout}>
      <LogoutSubmitButton />
    </form>
  );
}
