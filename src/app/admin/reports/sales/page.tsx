import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const DAYS = 30;
const MONTHS = 12;

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}
function monthKey(date: Date) {
  return date.toISOString().slice(0, 7);
}

export default async function SalesReportPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/reports/sales");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const since = new Date();
  since.setMonth(since.getMonth() - MONTHS);

  const [sales, products] = await Promise.all([
    prisma.order.findMany({
      where: { purpose: "PRODUCT_PURCHASE", status: "PAID", createdAt: { gte: since } },
      select: { createdAt: true, amount: true },
    }),
    prisma.product.findMany({
      include: { _count: { select: { entitlements: true } } },
      orderBy: { entitlements: { _count: "desc" } },
      take: 10,
    }),
  ]);

  const days: { date: string; count: number; total: number }[] = [];
  for (let i = DAYS - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({ date: dayKey(d), count: 0, total: 0 });
  }
  const byDay = new Map(days.map((d) => [d.date, d]));

  const months: { month: string; count: number; total: number }[] = [];
  for (let i = MONTHS - 1; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    months.push({ month: monthKey(d), count: 0, total: 0 });
  }
  const byMonth = new Map(months.map((m) => [m.month, m]));

  for (const s of sales) {
    const dayBucket = byDay.get(dayKey(s.createdAt));
    if (dayBucket) {
      dayBucket.count += 1;
      dayBucket.total += Number(s.amount);
    }
    const monthBucket = byMonth.get(monthKey(s.createdAt));
    if (monthBucket) {
      monthBucket.count += 1;
      monthBucket.total += Number(s.amount);
    }
  }

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/reports" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Reports &amp; Analytics
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Daily / Monthly Sales Report</h1>
      <p className="mt-1 text-sm text-navy-600">Completed product sales, grouped by day and by month.</p>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">Daily (last {DAYS} days)</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Date</th>
                <th className="px-4 py-2 font-medium">Sales</th>
                <th className="px-4 py-2 font-medium">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d.date} className="border-t border-navy-100">
                  <td className="px-4 py-2 text-navy-700">{d.date}</td>
                  <td className="px-4 py-2 text-navy-700">{d.count}</td>
                  <td className="px-4 py-2 text-navy-700">₹{d.total.toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">Monthly (last {MONTHS} months)</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Month</th>
                <th className="px-4 py-2 font-medium">Sales</th>
                <th className="px-4 py-2 font-medium">Revenue</th>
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

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">Best-selling products</h2>
        <ul className="mt-3 space-y-2">
          {products.map((p) => (
            <li key={p.id} className="flex justify-between rounded-lg border border-navy-100 bg-white p-3 text-sm">
              <span className="text-navy-900">{p.name}</span>
              <span className="text-navy-500">{p._count.entitlements} sold</span>
            </li>
          ))}
          {products.length === 0 && <p className="text-sm text-navy-500">No products yet.</p>}
        </ul>
      </section>
    </div>
  );
}
