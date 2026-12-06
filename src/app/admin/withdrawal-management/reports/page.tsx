import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const MONTHS = 12;

function monthKey(date: Date) {
  return date.toISOString().slice(0, 7);
}

export default async function PayoutReportsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/withdrawal-management/reports");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const since = new Date();
  since.setMonth(since.getMonth() - MONTHS);

  const [paidTotal, pendingTotal, approvedTotal, rejectedCount, paidRequests] = await Promise.all([
    prisma.withdrawalRequest.aggregate({ where: { status: "PAID" }, _sum: { amountInr: true }, _count: { _all: true } }),
    prisma.withdrawalRequest.aggregate({ where: { status: { in: ["PENDING", "UNDER_REVIEW"] } }, _sum: { amountInr: true } }),
    prisma.withdrawalRequest.aggregate({ where: { status: { in: ["APPROVED", "PROCESSING"] } }, _sum: { amountInr: true } }),
    prisma.withdrawalRequest.count({ where: { status: "REJECTED" } }),
    prisma.withdrawalRequest.findMany({ where: { status: "PAID", paidAt: { gte: since } }, select: { paidAt: true, amountInr: true } }),
  ]);

  const months: { month: string; count: number; total: number }[] = [];
  for (let i = MONTHS - 1; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    months.push({ month: monthKey(d), count: 0, total: 0 });
  }
  const byMonth = new Map(months.map((m) => [m.month, m]));
  for (const r of paidRequests) {
    if (!r.paidAt) continue;
    const bucket = byMonth.get(monthKey(r.paidAt));
    if (bucket) {
      bucket.count += 1;
      bucket.total += Number(r.amountInr);
    }
  }

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/withdrawal-management" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Withdrawal Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Payout Reports</h1>
      <p className="mt-1 text-sm text-navy-600">Total paid, pending, and rejected withdrawal amounts.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Total paid out</p>
          <p className="mt-1 text-2xl font-semibold text-navy-900">₹{Number(paidTotal._sum.amountInr ?? 0).toLocaleString("en-IN")}</p>
          <p className="mt-1 text-xs text-navy-500">{paidTotal._count._all} payment(s)</p>
        </div>
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Pending + under review</p>
          <p className="mt-1 text-2xl font-semibold text-navy-900">₹{Number(pendingTotal._sum.amountInr ?? 0).toLocaleString("en-IN")}</p>
        </div>
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Approved + processing</p>
          <p className="mt-1 text-2xl font-semibold text-navy-900">₹{Number(approvedTotal._sum.amountInr ?? 0).toLocaleString("en-IN")}</p>
        </div>
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Rejected requests</p>
          <p className="mt-1 text-2xl font-semibold text-navy-900">{rejectedCount}</p>
        </div>
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">Monthly payouts (last {MONTHS} months)</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Month</th>
                <th className="px-4 py-2 font-medium">Payments</th>
                <th className="px-4 py-2 font-medium">Total paid</th>
              </tr>
            </thead>
            <tbody>
              {[...months].reverse().map((m) => (
                <tr key={m.month} className="border-t border-navy-100">
                  <td className="px-4 py-2 text-navy-700">{m.month}</td>
                  <td className="px-4 py-2 text-navy-700">{m.count}</td>
                  <td className="px-4 py-2 text-navy-700">₹{m.total.toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
