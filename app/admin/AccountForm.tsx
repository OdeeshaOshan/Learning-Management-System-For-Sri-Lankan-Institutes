"use client";

import { useActionState, type ReactNode } from "react";
import { manageAccount } from "./actions";

export function AccountForm({
  children,
  submit,
  danger,
}: {
  children: ReactNode;
  submit: string;
  danger?: boolean;
}) {
  const [state, action, pending] = useActionState(manageAccount, null);

  return (
    <form action={action} className="grid max-w-sm gap-3">
      {children}
      {state && (
        <p
          role={state.ok ? "status" : "alert"}
          className={`text-sm font-bold ${state.ok ? "text-accent" : "text-[#843c31]"}`}
        >
          {state.message}
        </p>
      )}
      <button className={danger ? "btn-danger" : "btn"} disabled={pending}>
        {pending ? "Working…" : submit}
      </button>
    </form>
  );
}
