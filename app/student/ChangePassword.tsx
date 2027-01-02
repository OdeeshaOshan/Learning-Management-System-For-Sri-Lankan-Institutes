"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { changePassword } from "./password";

const fields = [
  ["current", "Current password", "current-password"],
  ["next", "New password", "new-password"],
  ["confirm", "Type the new password again", "new-password"],
];

export function ChangePassword() {
  const [state, action, pending] = useActionState(changePassword, null);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  return (
    <>
      <button type="button" className="btn-outline" onClick={() => setOpen(true)}>
        Change password
      </button>
      {open && (
        <dialog
          ref={dialog}
          aria-labelledby="change-password-heading"
          onCancel={() => setOpen(false)}
          onClose={() => setOpen(false)}
          className="m-auto max-h-[90dvh] w-[min(480px,calc(100%-2rem))] overflow-y-auto rounded-2xl border border-line bg-white p-5 text-ink shadow-xl backdrop:bg-[#2b111899] sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="change-password-heading" className="text-xl font-extrabold">
              Change password
            </h2>
            <button
              type="button"
              className="btn-outline"
              onClick={() => dialog.current?.close()}
              disabled={pending}
            >
              Close
            </button>
          </div>
          <form action={action} className="grid gap-4">
            {fields.map(([name, label, autoComplete]) => (
              <label key={name} className="label">
                {label}
                <input className="field" type="password" name={name} autoComplete={autoComplete} minLength={name === "current" ? undefined : 8} required />
              </label>
            ))}
            {state && (
              <p role={state.ok ? "status" : "alert"} className={`rounded-xl p-3 text-sm font-bold ${state.ok ? "bg-soft text-accent" : "bg-[#faece8] text-[#843c31]"}`}>
                {state.message}
              </p>
            )}
            <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save new password"}</button>
          </form>
        </dialog>
      )}
    </>
  );
}