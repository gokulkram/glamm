import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function SilverPointReportPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/reports/silver-points");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [byStatus, topHolders] = await Promise.all([
    prisma.silverPointLedger.groupBy({ by: ["status"], _sum: { points: true }, _count: { _all: true } }),
    prisma.silverPointLedger.groupBy({
      by: ["userId"],
      where: { status: "APPROVED" },
      _sum: { points: true },
      orderBy: { _sum: { points: "desc" } },
      take: 10,
    }),
  ]);

  const holderUsers = await prisma.user.findMany({
    where: { id: { in: topHolders.map((h) => h.userId) } },
    select: { id: true, memberId: true, name: true },
  });
  const userById = new Map(holderUsers.map((u) => [u.id, u]));

  const totalApproved = byStatus.find((b) => b.status === "APPROVED")?._sum.points ?? 0;

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/reports" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Reports &amp; Analytics
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Silver Point Report</h1>
      <p className="mt-1 text-sm text-navy-600">{totalApproved.toLocaleString("en-IN")} approved Silver Point(s) issued in total.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {byStatus.map((b) => (
          <div key={b.status} className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-navy-500">{b.status}</p>
            <p className="mt-1 text-2xl font-semibold text-navy-900">{(b._sum.points ?? 0).toLocaleString("en-IN")}</p>
            <p className="mt-1 text-xs text-navy-500">{b._count._all} entry/entries</p>
          </div>
        ))}
        {byStatus.length === 0 && <p className="text-sm text-navy-500">No Silver Point entries yet.</p>}
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">Top Silver Point holders</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Member</th>
                <th className="px-4 py-2 font-medium">Approved Silver Points</th>
              </tr>
            </thead>
            <tbody>
              {topHolders.map((h) => {
                const user = userById.get(h.userId);
                return (
                  <tr key={h.userId} className="border-t border-navy-100">
                    <td className="px-4 py-2 text-navy-900">
                      {user?.name ?? "—"} <span className="font-mono text-xs text-navy-400">{user?.memberId}</span>
                    </td>
                    <td className="px-4 py-2 text-navy-700">{(h._sum.points ?? 0).toLocaleString("en-IN")}</td>
                  </tr>
                );
              })}
              {topHolders.length === 0 && (
                <tr>
                  <td colSpan={2} className="px-4 py-6 text-center text-navy-500">
                    No approved Silver Points yet.
                  </td>
                </tr>
              )}
            </tbody>
            </table>
          </div>
        </div>
        <Link href="/admin/points/summary" className="mt-3 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-800">
          View all members&apos; point totals →
        </Link>
      </section>
    </div>
  );
}
