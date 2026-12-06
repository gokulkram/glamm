import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const DAYS = 30;

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export default async function DailyCollectionReportPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/payment-management/daily-collection");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const since = new Date();
  since.setDate(since.getDate() - DAYS);
  since.setHours(0, 0, 0, 0);

  const orders = await prisma.order.findMany({
    where: { status: "PAID", updatedAt: { gte: since } },
    select: { updatedAt: true, amount: true },
  });

  const days: { date: string; count: number; total: number }[] = [];
  for (let i = DAYS - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({ date: dayKey(d), count: 0, total: 0 });
  }
  const byDate = new Map(days.map((d) => [d.date, d]));
  for (const o of orders) {
    const bucket = byDate.get(dayKey(o.updatedAt));
    if (bucket) {
      bucket.count += 1;
      bucket.total += Number(o.amount);
    }
  }

  const grandTotal = days.reduce((sum, d) => sum + d.total, 0);
  const grandCount = days.reduce((sum, d) => sum + d.count, 0);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/payment-management" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Payment Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Daily Collection Report</h1>
      <p className="mt-1 text-sm text-navy-600">
        Paid orders grouped by the day they were marked paid, last {DAYS} days. Total collected: ₹
        {grandTotal.toLocaleString("en-IN")} across {grandCount} order(s).
      </p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Date</th>
              <th className="px-4 py-2 font-medium">Paid orders</th>
              <th className="px-4 py-2 font-medium">Collected</th>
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
    </div>
  );
}
