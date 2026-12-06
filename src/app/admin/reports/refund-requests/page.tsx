import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DAY_MS, monthKey, monthLabel } from "@/lib/complaint-reports";
import { ReportPage, ReportTable, MiniStat } from "@/components/admin/report-page";

const inr = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default async function RefundRequestsReportPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/reports/refund-requests");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const refunds = await prisma.refund.findMany({
    include: { order: { select: { orderNumber: true, user: { select: { memberId: true, name: true } } } } },
    orderBy: { createdAt: "desc" },
  });
  const now = Date.now();

  const byStatus = new Map<string, { count: number; amount: number }>();
  const byMonth = new Map<string, { count: number; amount: number; processed: number }>();
  for (const r of refunds) {
    const amt = Number(r.amount);
    const s = byStatus.get(r.status) ?? { count: 0, amount: 0 };
    s.count++;
    s.amount += amt;
    byStatus.set(r.status, s);

    const key = monthKey(r.createdAt);
    const m = byMonth.get(key) ?? { count: 0, amount: 0, processed: 0 };
    m.count++;
    m.amount += amt;
    if (r.status === "PROCESSED") m.processed++;
    byMonth.set(key, m);
  }
  const total = refunds.reduce((sum, r) => sum + Number(r.amount), 0);
  const pending = byStatus.get("REQUESTED");

  return (
    <ReportPage title="Refund Requests" intro="Every refund request, by status and by month. Process refunds from Payment → Refund Management.">
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MiniStat label="Total requests" value={refunds.length} />
        <MiniStat label="Total amount" value={inr(total)} />
        <MiniStat label="Pending" value={pending?.count ?? 0} tone={pending?.count ? "amber" : "navy"} />
        <MiniStat label="Processed amount" value={inr(byStatus.get("PROCESSED")?.amount ?? 0)} tone="green" />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="text-lg font-semibold text-navy-900">By status</h2>
          <ReportTable head={["Status", "Requests", "Amount"]} empty={byStatus.size === 0}>
            {[...byStatus.entries()].map(([status, s]) => (
              <tr key={status} className="border-t border-navy-100">
                <td className="px-4 py-2 font-medium text-navy-900">{status}</td>
                <td className="px-4 py-2 text-navy-700">{s.count}</td>
                <td className="px-4 py-2 text-navy-700">{inr(s.amount)}</td>
              </tr>
            ))}
          </ReportTable>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-navy-900">By month</h2>
          <ReportTable head={["Month", "Requests", "Processed", "Amount"]} empty={byMonth.size === 0}>
            {[...byMonth.entries()].map(([key, m]) => (
              <tr key={key} className="border-t border-navy-100">
                <td className="px-4 py-2 font-medium text-navy-900">{monthLabel(key)}</td>
                <td className="px-4 py-2 text-navy-700">{m.count}</td>
                <td className="px-4 py-2 text-navy-700">{m.processed}</td>
                <td className="px-4 py-2 text-navy-700">{inr(m.amount)}</td>
              </tr>
            ))}
          </ReportTable>
        </section>
      </div>

      <h2 className="mt-8 text-lg font-semibold text-navy-900">All requests</h2>
      <ReportTable head={["Order", "Member", "Amount", "Reason", "Status", "Requested", "Waiting"]} empty={refunds.length === 0}>
        {refunds.map((r) => (
          <tr key={r.id} className="border-t border-navy-100">
            <td className="px-4 py-2 font-mono text-xs text-navy-900">{r.order.orderNumber}</td>
            <td className="px-4 py-2 text-navy-700">{r.order.user.memberId} <span className="text-navy-400">· {r.order.user.name}</span></td>
            <td className="px-4 py-2 text-navy-700">{inr(Number(r.amount))}</td>
            <td className="max-w-xs truncate px-4 py-2 text-navy-700">{r.reason}</td>
            <td className="px-4 py-2 text-navy-700">{r.status}</td>
            <td className="px-4 py-2 text-navy-700">{r.createdAt.toLocaleDateString("en-IN")}</td>
            <td className="px-4 py-2 text-navy-700">
              {r.status === "REQUESTED" ? `${Math.floor((now - r.createdAt.getTime()) / DAY_MS)} day(s)` : "—"}
            </td>
          </tr>
        ))}
      </ReportTable>
    </ReportPage>
  );
}
