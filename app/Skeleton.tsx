export function Skeleton({ message = "Loading, please wait…" }: { message?: string }) {
  return (
    <div role="status" className="mx-auto w-full max-w-5xl bg-white px-5 py-8">
      <p className="mb-5 text-sm font-bold text-accent">{message}</p>
      <div aria-hidden="true" className="grid gap-4 motion-safe:animate-pulse sm:grid-cols-2">
        {[1, 2, 3, 4].map((card) => (
          <div key={card} className="rounded-2xl border border-line p-5 shadow-sm">
            <div className="h-4 w-1/2 rounded bg-soft" />
            <div className="mt-4 h-24 rounded-xl bg-soft" />
          </div>
        ))}
      </div>
    </div>
  );
}
