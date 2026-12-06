import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function DataAuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ targetType?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/security-administration/data-audit-logs");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { targetType } = await searchParams;

  const rawCounts = await prisma.adminAuditLog.groupBy({
    by: ["targetType"],
    _count: { targetType: true },
    orderBy: { _count: { targetType: "desc" } },
  });
  const counts = rawCounts.filter(
    (c): c is typeof c & { targetType: string } => c.targetType !== null,
  );

  const entries = targetType
    ? await prisma.adminAuditLog.findMany({
        where: { targetType },
        include: { actor: { select: { memberId: true, name: true } } },
        orderBy: { createdAt: "desc" },
        take: 100,
      })
    : [];

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/security-administration" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Security & Administration
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Data Audit Logs</h1>
      <p className="mt-1 text-sm text-navy-600">The same audit trail as Admin Activity Logs, grouped by what each entry affected.</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {counts.map((c) => (
          <Link
            key={c.targetType}
            href={`/admin/security-administration/data-audit-logs?targetType=${encodeURIComponent(c.targetType)}`}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              c.targetType === targetType ? "bg-indigo-600 text-white" : "bg-navy-100 text-navy-700 hover:bg-navy-200"
            }`}
          >
            {c.targetType} ({c._count.targetType})
          </Link>
        ))}
        {counts.length === 0 && <p className="text-sm text-navy-500">No audited data changes yet.</p>}
      </div>

      {targetType && (
        <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">When</th>
                <th className="px-4 py-2 font-medium">Admin</th>
                <th className="px-4 py-2 font-medium">Action</th>
                <th className="px-4 py-2 font-medium">Target ID</th>
                <th className="px-4 py-2 font-medium">Details</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id} className="border-t border-navy-100 align-top">
                  <td className="px-4 py-2 text-navy-700">{e.createdAt.toLocaleString("en-IN")}</td>
                  <td className="px-4 py-2 text-navy-700">{e.actor.memberId}</td>
                  <td className="px-4 py-2 font-medium text-navy-900">{e.action}</td>
                  <td className="px-4 py-2 font-mono text-xs text-navy-500">{e.targetId ? `${e.targetId.slice(0, 12)}...` : "—"}</td>
                  <td className="px-4 py-2 font-mono text-xs text-navy-500">{e.metadata ? JSON.stringify(e.metadata) : "—"}</td>
                </tr>
              ))}
              {entries.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                    No entries for this type.
                  </td>
                </tr>
              )}
            </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
