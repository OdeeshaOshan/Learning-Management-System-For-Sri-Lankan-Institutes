import type {
  TeacherOverviewData,
  TeacherPaymentCounts,
} from "@/lib/teacher-overview";
import { ScrollableList } from "./ui";
type OverviewIcon = "classes" | "students" | "late" | "unpaid" | "paid" | "free";

const iconPaths: Record<OverviewIcon, string> = {
  classes: "m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5",
  students: "M15.5 21v-2a4 4 0 0 0-4-4h-5a4 4 0 0 0-4 4v2m19 0v-2a4 4 0 0 0-3-3.87M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm7 0a4 4 0 0 1 0 8",
  late: "M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  unpaid: "M20 8V6a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V7m19 6h-5a1.5 1.5 0 0 0 0 3h5",
  paid: "m5 12 4 4L19 6",
  free: "M12 3v18m-5-13h8a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h9",
};

function Icon({ name, size = 20 }: { name: OverviewIcon; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}

function formatMonth(month: string) {
  return new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
}

function paymentTone(group: keyof TeacherPaymentCounts) {
  if (group === "late") return "bg-[#fff3db] text-[#754800]";
  if (group === "unpaid") return "bg-[#fae8ec] text-[#8f2337]";
  if (group === "freeCard") return "bg-[#f3eef0] text-[#5b4b50]";
  if (group === "paid") return "bg-[#eaf4ed] text-[#276344]";
  return "bg-soft text-accent";
}

export function TeacherOverview({ data }: { data: TeacherOverviewData }) {
  const stats: {
    label: string;
    count: number;
    icon: OverviewIcon;
    hint: string;
    tint: string;
  }[] = [
    {
      label: "Classes",
      count: data.classCount,
      icon: "classes",
      hint: "Active classes",
      tint: "bg-soft text-accent",
    },
    {
      label: "Students",
      count: data.studentCount,
      icon: "students",
      hint: "Student accounts",
      tint: "bg-soft text-accent",
    },
    {
      label: "Late this month",
      count: data.paymentCounts.late,
      icon: "late",
      hint: "Class enrollments",
      tint: paymentTone("late"),
    },
    {
      label: "Unpaid this month",
      count: data.paymentCounts.unpaid,
      icon: "unpaid",
      hint: "Class enrollments",
      tint: paymentTone("unpaid"),
    },
  ];
  const paymentGroups: {
    key: keyof TeacherPaymentCounts;
    label: string;
    icon: OverviewIcon;
  }[] = [
    { key: "paid", label: "Paid", icon: "paid" },
    { key: "late", label: "Late", icon: "late" },
    { key: "unpaid", label: "Unpaid", icon: "unpaid" },
    { key: "freeCard", label: "Free card", icon: "free" },
  ];
  const totalPayments = paymentGroups.reduce(
    (total, group) => total + data.paymentCounts[group.key],
    0,
  );

  return (
    <>
      <section
        aria-labelledby="overview-title"
        className="relative flex min-h-[176px] items-center justify-between overflow-hidden rounded-[20px] border border-line bg-[#fff5f6] px-5 py-6 sm:min-h-[194px] sm:px-8"
      >
        <div className="min-w-0">
          <p className="text-sm font-extrabold tracking-[0.095em] text-accent uppercase">
            Teacher dashboard
          </p>
          <h1
            id="overview-title"
            className="mt-2 text-[35px] leading-[1.1] font-extrabold tracking-[-0.055em] sm:text-[44px]"
          >
            Overview
          </h1>
          <p className="mt-2.5 max-w-md text-sm leading-6 text-muted sm:text-base">
            Manage your classes, students and lessons from one place.
          </p>
        </div>
      </section>

      <div className="mt-7 mb-3.5 flex flex-wrap items-center justify-between gap-2 sm:mt-8">
        <h2 className="text-xl font-extrabold tracking-[-0.035em] sm:text-2xl">At a glance</h2>
        <span className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-line px-2.5 text-sm font-bold text-accent">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4 fill-none stroke-current"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M7 3v4m10-4v4M3 10h18" />
          </svg>
          {formatMonth(data.month)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:gap-4">
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="min-w-0 rounded-2xl border border-line bg-white p-3.5 shadow-[0_2px_5px_#2b1d2104] sm:p-4 lg:p-5"
          >
            <span className={`grid size-10 place-items-center rounded-[11px] ${stat.tint}`}>
              <Icon name={stat.icon} />
            </span>
            <p className="mt-3 text-[32px] leading-none font-extrabold tracking-[-0.05em] tabular-nums sm:text-[35px]">
              {stat.count}
            </p>
            <p className="mt-2.5 text-sm leading-5 font-extrabold">{stat.label}</p>
            <p className="mt-1 hidden text-sm text-muted sm:block">{stat.hint}</p>
          </article>
        ))}
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <section
          className="min-w-0 rounded-2xl border border-line bg-white shadow-[0_2px_5px_#2b1d2104]"
          aria-labelledby="payment-summary-title"
        >
          <div className="border-b border-line px-4 py-3.5 sm:px-5">
            <h2
              id="payment-summary-title"
              className="text-lg leading-tight font-extrabold tracking-[-0.025em]"
            >
              Payment summary
            </h2>
            <p className="mt-1 text-sm text-muted">By status · {formatMonth(data.month)}</p>
          </div>
          <ul className="grid gap-3.5 px-4 py-4 sm:px-5">
            {paymentGroups.map((group) => {
              const count = data.paymentCounts[group.key];
              const share = totalPayments > 0 ? (count / totalPayments) * 100 : 0;
              return (
                <li
                  key={group.key}
                  className="grid grid-cols-[90px_1fr_28px] items-center gap-3"
                >
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold ${paymentTone(group.key)}`}
                  >
                    <Icon name={group.icon} size={13} />
                    {group.label}
                  </span>
                  <div
                    aria-hidden="true"
                    className="h-1.5 overflow-hidden rounded-full bg-soft"
                  >
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${share}%` }}
                    />
                  </div>
                  <span className="text-right text-sm font-extrabold tabular-nums">{count}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          className="min-w-0 rounded-2xl border border-line bg-white shadow-[0_2px_5px_#2b1d2104]"
          aria-labelledby="class-summary-title"
        >
          <div className="border-b border-line px-4 py-3.5 sm:px-5">
            <h2
              id="class-summary-title"
              className="text-lg leading-tight font-extrabold tracking-[-0.025em]"
            >
              Classes
            </h2>
            <p className="mt-1 text-sm text-muted">Your teaching groups</p>
          </div>
          {data.classes.length > 0 ? (
            <ScrollableList className="divide-y divide-line">
              {data.classes.map((classRow) => (
                <li
                  key={classRow.class_id}
                  className="flex min-h-14 flex-wrap items-center justify-between gap-1 px-4 py-2 sm:px-5"
                >
                  <span className="text-sm font-extrabold">{classRow.class_name}</span>
                  <span className="text-sm text-muted">ID: {classRow.class_id}</span>
                </li>
              ))}
            </ScrollableList>
          ) : (
            <p className="px-4 py-6 text-center text-sm text-muted sm:px-5">
              No classes have been created yet.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
