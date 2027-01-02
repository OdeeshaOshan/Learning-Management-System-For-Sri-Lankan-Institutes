"use client";

export function SigningInScreen() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[100] grid place-items-center bg-paper/95 p-6 text-center backdrop-blur-sm"
    >
      <div className="grid justify-items-center gap-4">
        <span
          aria-hidden="true"
          className="size-10 animate-spin rounded-full border-4 border-line border-t-pine"
        />
        <p className="text-lg font-extrabold text-ink">Signing you in…</p>
        <p className="text-sm text-muted">Please wait while we open your dashboard.</p>
      </div>
    </div>
  );
}
