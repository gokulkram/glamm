import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTotalJoiningStats, getMemberStatusBreakdown } from "@/lib/admin-reports";

const DAYS = 30;

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-700",
  PENDING: "bg-amber-100 text-amber-700",
  SUSPENDED: "bg-rose-100 text-rose-700",
  INACTIVE: "bg-navy-100 text-navy-600",
};

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export default async function MemberRegistrationReportPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/reports/registrations");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const since = new Date();
  since.setDate(since.getDate() - DAYS);
  since.setHours(0, 0, 0, 0);

  const [joiningStats, statusBreakdown, methodCounts, recentRegistrations, recentSignups] = await Promise.all([
    getTotalJoiningStats(),
    getMemberStatusBreakdown(),
    prisma.registration.groupBy({ by: ["method"], _count: { _all: true } }),
    prisma.registration.findMany({
      include: { user: { select: { memberId: true, name: true } }, sponsor: { select: { memberId: true, name: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.registration.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
  ]);

  const days: { date: string; count: number }[] = [];
  for (let i = DAYS - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({ date: dayKey(d), count: 0 });
  }
  const byDate = new Map(days.map((d) => [d.date, d]));
  for (const r of recentSignups) {
    const bucket = byDate.get(dayKey(r.createdAt));
    if (bucket) bucket.count += 1;
  }

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/reports" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Reports &amp; Analytics
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Member Registration Report</h1>
      <p className="mt-1 text-sm text-navy-600">
        {joiningStats.totalRegistrations} total registration(s) · {joiningStats.members} member(s) · {joiningStats.customers} customer(s)
      </p>

      <section className="mt-6 grid gap-6 sm:grid-cols-2">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">Member status</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {Object.entries(statusBreakdown).map(([status, count]) => (
              <span key={status} className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_COLORS[status] ?? "bg-navy-100 text-navy-600"}`}>
                {status}: {count}
              </span>
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">By registration method</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {methodCounts.map((m) => (
              <span key={m.method} className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-medium text-indigo-700">
                {m.method}: {m._count._all}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">Daily signups (last {DAYS} days)</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {days.map((d) => (
            <div key={d.date} className="rounded-lg border border-navy-100 bg-white px-3 py-2 text-center">
              <p className="text-[10px] text-navy-500">{d.date.slice(5)}</p>
              <p className="text-sm font-semibold text-navy-900">{d.count}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">Recent registrations</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Member</th>
                <th className="px-4 py-2 font-medium">Method</th>
                <th className="px-4 py-2 font-medium">Sponsor</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {recentRegistrations.map((r) => (
                <tr key={r.id} className="border-t border-navy-100">
                  <td className="px-4 py-2 text-navy-900">
                    {r.user.memberId} <span className="text-navy-400">· {r.user.name}</span>
                  </td>
                  <td className="px-4 py-2 text-navy-700">{r.method}</td>
                  <td className="px-4 py-2 font-mono text-xs text-navy-700">{r.sponsor?.memberId ?? "—"}</td>
                  <td className="px-4 py-2 text-navy-700">{r.status}</td>
                  <td className="px-4 py-2 text-navy-700">{r.createdAt.toLocaleDateString("en-IN")}</td>
                </tr>
              ))}
              {recentRegistrations.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                    No registrations yet.
                  </td>
                </tr>
              )}
            </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
