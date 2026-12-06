import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const PAGE_SIZE = 50;

export default async function AdminAuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/audit-log");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  const [logs, total] = await Promise.all([
    prisma.adminAuditLog.findMany({
      include: { actor: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.adminAuditLog.count(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Admin audit log</h1>
      <p className="mt-1 text-sm text-navy-600">{total} action(s) recorded.</p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">When</th>
              <th className="px-4 py-2 font-medium">Admin</th>
              <th className="px-4 py-2 font-medium">Action</th>
              <th className="px-4 py-2 font-medium">Target</th>
              <th className="px-4 py-2 font-medium">Details</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-t border-navy-100 align-top">
                <td className="px-4 py-2 text-navy-700">
                  {log.createdAt.toLocaleString("en-IN")}
                </td>
                <td className="px-4 py-2 text-navy-700">{log.actor.memberId}</td>
                <td className="px-4 py-2 font-medium text-navy-900">{log.action}</td>
                <td className="px-4 py-2 text-navy-700">
                  {log.targetType}
                  {log.targetId ? ` · ${log.targetId.slice(0, 10)}...` : ""}
                </td>
                <td className="px-4 py-2 font-mono text-xs text-navy-500">
                  {log.metadata ? JSON.stringify(log.metadata) : "—"}
                </td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                  No admin actions recorded yet.
                </td>
              </tr>
            )}
          </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex gap-2 text-sm">
          {page > 1 && (
            <Link href={`/admin/audit-log?page=${page - 1}`} className="text-navy-700 underline">
              ← Previous
            </Link>
          )}
          <span className="text-navy-500">
            Page {page} of {totalPages}
          </span>
          {page < totalPages && (
            <Link href={`/admin/audit-log?page=${page + 1}`} className="text-navy-700 underline">
              Next →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
