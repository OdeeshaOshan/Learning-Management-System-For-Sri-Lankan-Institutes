"use client";

import {
  createContext,
  startTransition,
  useActionState,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { run, type ActionName } from "./run";

const Close = createContext<(() => void) | null>(null);

export function ActionForm({
  name,
  children,
  submit,
  danger,
  reset,
  className = "grid gap-4",
}: {
  name: ActionName;
  children: ReactNode;
  submit: string;
  danger?: boolean;
  reset?: boolean;
  className?: string;
}) {
  const [state, dispatch, pending] = useActionState(run.bind(null, name), null);
  const form = useRef<HTMLFormElement>(null);
  const close = useContext(Close);

  useEffect(() => {
    if (!state?.ok) return;
    if (close) close();
    else if (reset) form.current?.reset();
  }, [state, close, reset]);

  return (
    <form
      ref={form}
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      {children}
      {state && (
        <p
          role={state.ok ? "status" : "alert"}
          className={`rounded-xl p-3 text-sm font-bold ${
            state.ok ? "bg-soft text-accent" : "bg-[#fae8ec] text-[#8f2337]"
          }`}
        >
          {state.message}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button className={danger ? "btn-danger" : "btn"} disabled={pending}>
          {pending ? "Working…" : submit}
        </button>
        {close && (
          <button type="button" className="btn-outline" onClick={close} disabled={pending}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function Dialog({ title, children }: { title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useContext(Close);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close ?? undefined}
      className="m-auto max-h-[90dvh] w-[min(480px,calc(100%-2rem))] overflow-y-auto rounded-2xl border border-line bg-white p-5 text-left text-ink backdrop:bg-[#2b111899]"
    >
      <h2 className="mb-4 text-xl font-extrabold">{title}</h2>
      {children}
    </dialog>
  );
}

export function Modal({
  trigger,
  title,
  danger,
  children,
}: {
  trigger: string;
  title: string;
  danger?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className={danger ? "btn-outline !text-[#843c31]" : "btn-outline"}
        onClick={() => setOpen(true)}
      >
        {trigger}
      </button>
      {open && (
        <Close.Provider value={() => setOpen(false)}>
          <Dialog title={title}>{children}</Dialog>
        </Close.Provider>
      )}
    </>
  );
}

export function SearchList({
  items,
  placeholder,
  empty,
}: {
  items: { id: number | string; text: string; node: ReactNode }[];
  placeholder: string;
  empty: string;
}) {
  const [query, setQuery] = useState("");
  const shown = items.filter((item) =>
    item.text.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="grid gap-3">
      <input
        type="search"
        className="field"
        aria-label={placeholder}
        placeholder={placeholder}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {shown.length === 0 && (
        <p className="py-4 text-center text-sm text-muted">
          {query ? "No matches." : empty}
        </p>
      )}
      <ul className="grid gap-3">
        {shown.map((item) => (
          <li key={item.id} className="rounded-xl border border-line p-3">
            {item.node}
          </li>
        ))}
      </ul>
    </div>
  );
}
