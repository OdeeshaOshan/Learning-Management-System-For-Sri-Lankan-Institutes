// app/dashboard/page.tsx

type Result = {
  name: string;
  subject: string;
  date: string; // YYYY-MM-DD
  marks: number; // out of 100
};

// Sample data. Later, load this from your database.
const student = { name: "Nimali" };

const papers: Result[] = [
  { name: "Paper 1", subject: "Mathematics", date: "2026-09-12", marks: 58 },
  { name: "Paper 2", subject: "Mathematics", date: "2026-10-10", marks: 66 },
  { name: "Paper 3", subject: "Mathematics", date: "2026-11-14", marks: 71 },
  { name: "Paper 4", subject: "Mathematics", date: "2026-12-12", marks: 79 },
];

const exams: Result[] = [
  { name: "First term exam", subject: "Mathematics", date: "2026-04-03", marks: 62 },
  { name: "Second term exam", subject: "Mathematics", date: "2026-08-07", marks: 68 },
  { name: "Third term exam", subject: "Mathematics", date: "2026-12-04", marks: 76 },
];

const grade = (m: number) =>
  m >= 75 ? "A" : m >= 65 ? "B" : m >= 50 ? "C" : m >= 35 ? "S" : "W";

const average = (list: Result[]) =>
  list.length ? Math.round(list.reduce((sum, r) => sum + r.marks, 0) / list.length) : 0;

const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

function ResultList({ title, results }: { title: string; results: Result[] }) {
  return (
    <section>
      <div className="flex items-baseline justify-between border-b-2 border-gray-900 pb-2">
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="text-sm text-gray-600">Average {average(results)}</p>
      </div>

      {results.length === 0 ? (
        <p className="py-6 text-gray-600">No marks yet. They will appear after marking.</p>
      ) : (
        <ul>
          {results.map((r) => (
            <li key={r.name} className="border-b border-gray-200 py-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium">{r.name}</p>
                  <p className="text-sm text-gray-600">
                    {r.subject}, {formatDate(r.date)}
                  </p>
                </div>
                <p className="text-right tabular-nums">
                  <span className="text-2xl font-semibold">{r.marks}</span>
                  <span className="ml-3 inline-block w-5 font-semibold text-blue-700">
                    {grade(r.marks)}
                  </span>
                </p>
              </div>
              <div className="mt-2 h-1.5 bg-gray-100" aria-hidden="true">
                <div className="h-full bg-blue-700" style={{ width: `${r.marks}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Dashboard() {
  const latest = papers[papers.length - 1];
  const previous = papers[papers.length - 2];
  const change = latest && previous ? latest.marks - previous.marks : 0;

  return (
    <main className="min-h-screen bg-white px-5 py-10 text-gray-900">
      <div className="mx-auto max-w-4xl">
        <header className="mb-10">
          <h1 className="text-3xl font-semibold tracking-tight">
            Welcome back, {student.name}
          </h1>
          {latest && (
            <p className="mt-2 text-gray-600">
              You scored {latest.marks} on {latest.name}
              {change > 0 && `, ${change} more than last time`}.
            </p>
          )}
        </header>

        <div className="grid gap-10 md:grid-cols-2">
          <ResultList title="Papers" results={papers} />
          <ResultList title="Exams" results={exams} />
        </div>
      </div>
    </main>
  );
}