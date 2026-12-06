import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PENDING_STATUSES, RESOLVED_STATUSES, resolutionDays, average, formatDays } from "@/lib/complaint-reports";
import { ReportPage, ReportTable } from "@/components/admin/report-page";

export default async function ProductWiseComplaintsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/reports/complaints/by-product");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [complaints, salesByProduct] = await Promise.all([
    prisma.supportTicket.findMany({
      where: { type: "COMPLAINT" },
      select: {
        status: true,
        createdAt: true,
        updatedAt: true,
        resolvedAt: true,
        product: { select: { id: true, name: true } },
      },
    }),
    prisma.downloadEntitlement.groupBy({ by: ["productId"], _count: { _all: true } }),
  ]);
  const sales = new Map(salesByProduct.map((s) => [s.productId, s._count._all]));

  type Row = { id: string | null; name: string; total: number; pending: number; resolved: number; days: number[] };
  const rows = new Map<string, Row>();
  for (const c of complaints) {
    const key = c.product?.id ?? "none";
    const row = rows.get(key) ?? { id: c.product?.id ?? null, name: c.product?.name ?? "Not linked to a product", total: 0, pending: 0, resolved: 0, days: [] };
    row.total++;
    if (PENDING_STATUSES.includes(c.status)) row.pending++;
    if (RESOLVED_STATUSES.includes(c.status)) {
      row.resolved++;
      const d = resolutionDays(c);
      if (d !== null) row.days.push(d);
    }
    rows.set(key, row);
  }
  const sorted = [...rows.values()].sort((a, b) => (a.id === null ? 1 : b.id === null ? -1 : b.total - a.total));

  return (
    <ReportPage
      title="Product-wise Complaints"
      intro="Complaints grouped by the purchased product the member picked when raising them. Complaint rate = complaints ÷ units sold."
    >
      <ReportTable head={["Product", "Complaints", "Pending", "Resolved", "Units sold", "Complaint rate", "Avg. resolution"]} empty={sorted.length === 0}>
        {sorted.map((r) => {
          const sold = r.id ? sales.get(r.id) ?? 0 : null;
          return (
            <tr key={r.id ?? "none"} className="border-t border-navy-100">
              <td className={`px-4 py-2 ${r.id ? "font-medium text-navy-900" : "italic text-navy-500"}`}>{r.name}</td>
              <td className="px-4 py-2 text-navy-900">{r.total}</td>
              <td className="px-4 py-2 text-navy-700">{r.pending}</td>
              <td className="px-4 py-2 text-navy-700">{r.resolved}</td>
              <td className="px-4 py-2 text-navy-700">{sold ?? "—"}</td>
              <td className="px-4 py-2 text-navy-700">{sold ? `${((r.total / sold) * 100).toFixed(1)}%` : "—"}</td>
              <td className="px-4 py-2 text-navy-700">{formatDays(average(r.days))}</td>
            </tr>
          );
        })}
      </ReportTable>

      <p className="mt-4 text-xs text-navy-500">
        Members can link a complaint to a product from{" "}
        <Link href="/dashboard/support" className="underline">
          Dashboard → Support
        </Link>
        . Complaints raised before this option existed show under &quot;Not linked to a product&quot;.
      </p>
    </ReportPage>
  );
}
