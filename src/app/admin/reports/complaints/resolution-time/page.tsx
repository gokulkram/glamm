import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  RESOLVED_STATUSES,
  resolutionDays,
  average,
  median,
  formatDays,
  OVERDUE_DAYS,
} from "@/lib/complaint-reports";
import { ReportPage, ReportTable, MiniStat } from "@/components/admin/report-page";

const BUCKETS = [
  { label: "Within 1 day", max: 1 },
  { label: "1 – 3 days", max: 3 },
  { label: "3 – 7 days", max: 7 },
  { label: `7 – ${OVERDUE_DAYS} days`, max: OVERDUE_DAYS },
  { label: `Over ${OVERDUE_DAYS} days`, max: Infinity },
];

export default async function ComplaintResolutionTimePage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/reports/complaints/resolution-time");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const resolved = await prisma.supportTicket.findMany({
    where: { type: "COMPLAINT", status: { in: RESOLVED_STATUSES } },
    include: { user: { select: { memberId: true } } },
    orderBy: { createdAt: "desc" },
  });
  const withDays = resolved.map((t) => ({ ...t, days: resolutionDays(t) ?? 0 }));
  const days = withDays.map((t) => t.days);
  const withinLimit = days.filter((d) => d <= OVERDUE_DAYS).length;

  const bucketCounts = BUCKETS.map((b, i) => days.filter((d) => d <= b.max && (i === 0 || d > (BUCKETS[i - 1]?.max ?? 0))).length);
  const slowest = [...withDays].sort((a, b) => b.days - a.days).slice(0, 20);

  return (
    <ReportPage title="Complaint Resolution Time" intro="How long resolved complaints took, from the member raising them to an admin marking them resolved or closed.">
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MiniStat label="Resolved complaints" value={resolved.length} />
        <MiniStat label="Average time" value={formatDays(average(days))} />
        <MiniStat label="Median time" value={formatDays(median(days))} />
        <MiniStat
          label={`Resolved within ${OVERDUE_DAYS} days`}
          value={resolved.length ? `${Math.round((withinLimit / resolved.length) * 100)}%` : "—"}
          tone={resolved.length && withinLimit < resolved.length ? "amber" : "green"}
        />
      </div>

      <h2 className="mt-8 text-lg font-semibold text-navy-900">Distribution</h2>
      <div className="mt-3 space-y-2">
        {BUCKETS.map((b, i) => {
          const count = bucketCounts[i] ?? 0;
          const pct = resolved.length ? (count / resolved.length) * 100 : 0;
          return (
            <div key={b.label} className="flex items-center gap-3 text-sm">
              <span className="w-32 shrink-0 text-navy-700">{b.label}</span>
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-navy-50">
                <div className={`h-full rounded-full ${b.max === Infinity ? "bg-rose-500" : "bg-indigo-500"}`} style={{ width: `${pct}%` }} />
              </div>
              <span className="w-16 shrink-0 text-right tabular-nums text-navy-900">{count}</span>
            </div>
          );
        })}
      </div>

      <h2 className="mt-8 text-lg font-semibold text-navy-900">Slowest resolutions</h2>
      <ReportTable head={["Subject", "Member", "Opened", "Resolved", "Took"]} empty={slowest.length === 0}>
        {slowest.map((t) => (
          <tr key={t.id} className="border-t border-navy-100">
            <td className="px-4 py-2">
              <Link href={`/admin/tickets/${t.id}`} className="text-navy-900 underline">
                {t.subject}
              </Link>
            </td>
            <td className="px-4 py-2 text-navy-700">{t.user.memberId}</td>
            <td className="px-4 py-2 text-navy-700">{t.createdAt.toLocaleDateString("en-IN")}</td>
            <td className="px-4 py-2 text-navy-700">{(t.resolvedAt ?? t.updatedAt).toLocaleDateString("en-IN")}</td>
            <td className={`px-4 py-2 ${t.days > OVERDUE_DAYS ? "font-semibold text-rose-600" : "text-navy-700"}`}>{formatDays(t.days)}</td>
          </tr>
        ))}
      </ReportTable>
    </ReportPage>
  );
}
