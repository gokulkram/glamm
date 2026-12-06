import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTotalCollection } from "@/lib/admin-reports";

const DAYS = 30;

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export default async function RevenueReportPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/reports/revenue");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const since = new Date();
  since.setDate(since.getDate() - DAYS);
  since.setHours(0, 0, 0, 0);

  const [collection, registrationRevenue, productRevenue, recentPaidOrders] = await Promise.all([
    getTotalCollection(),
    prisma.order.aggregate({ where: { status: "PAID", purpose: { startsWith: "REGISTRATION_" } }, _sum: { amount: true } }),
    prisma.order.aggregate({ where: { status: "PAID", purpose: "PRODUCT_PURCHASE" }, _sum: { amount: true } }),
    prisma.order.findMany({ where: { status: "PAID", createdAt: { gte: since } }, select: { createdAt: true, amount: true } }),
  ]);

  const days: { date: string; total: number }[] = [];
  for (let i = DAYS - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({ date: dayKey(d), total: 0 });
  }
  const byDate = new Map(days.map((d) => [d.date, d]));
  for (const o of recentPaidOrders) {
    const bucket = byDate.get(dayKey(o.createdAt));
    if (bucket) bucket.total += Number(o.amount);
  }

  const registrationTotal = Number(registrationRevenue._sum.amount ?? 0);
  const productTotal = Number(productRevenue._sum.amount ?? 0);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/reports" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Reports &amp; Analytics
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Revenue Report</h1>
      <p className="mt-1 text-sm text-navy-600">₹{collection.totalInr.toLocaleString("en-IN")} total collected, across {collection.paidOrderCount} paid order(s).</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Registration revenue</p>
          <p className="mt-1 text-2xl font-semibold text-navy-900">₹{registrationTotal.toLocaleString("en-IN")}</p>
        </div>
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Product revenue</p>
          <p className="mt-1 text-2xl font-semibold text-navy-900">₹{productTotal.toLocaleString("en-IN")}</p>
        </div>
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">Daily revenue (last {DAYS} days)</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Date</th>
                <th className="px-4 py-2 font-medium">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d.date} className="border-t border-navy-100">
                  <td className="px-4 py-2 text-navy-700">{d.date}</td>
                  <td className="px-4 py-2 text-navy-700">₹{d.total.toLocaleString("en-IN")}</td>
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
