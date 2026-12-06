import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft, CheckCircle2, XCircle, Download } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TriggerBackupButton } from "@/components/admin/trigger-backup-button";
import { RestoreBackupControl } from "@/components/admin/restore-backup-control";

function formatBytes(bytes: number) {
  if (bytes <= 0) return "—";
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(2)} MB` : `${(bytes / 1024).toFixed(1)} KB`;
}

export default async function DatabaseBackupHistoryPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/security-administration/backup-history");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [backups, restores] = await Promise.all([
    prisma.databaseBackupLog.findMany({
      include: { triggeredBy: { select: { memberId: true, name: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.databaseRestoreLog.findMany({
      include: { triggeredBy: { select: { memberId: true, name: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/security-administration" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Security & Administration
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Database Backup History</h1>
      <p className="mt-1 text-sm text-navy-600">
        Manual, on-demand backups only — there is no scheduled/automated job. Each run creates a real
        <code className="mx-1 rounded bg-navy-100 px-1">pg_dump</code> file in a local, non-public
        <code className="mx-1 rounded bg-navy-100 px-1">backups/</code> folder on the server.
      </p>

      <div className="mt-6">
        <TriggerBackupButton />
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">File</th>
              <th className="px-4 py-2 font-medium">Size</th>
              <th className="px-4 py-2 font-medium">Triggered by</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Date</th>
              <th className="px-4 py-2 font-medium">Download</th>
              <th className="px-4 py-2 font-medium">Restore</th>
            </tr>
          </thead>
          <tbody>
            {backups.map((b) => (
              <tr key={b.id} className="border-t border-navy-100">
                <td className="px-4 py-2 font-mono text-xs text-navy-900">{b.filename}</td>
                <td className="px-4 py-2 text-navy-700">{formatBytes(b.sizeBytes)}</td>
                <td className="px-4 py-2 text-navy-700">{b.triggeredBy.name}</td>
                <td className="px-4 py-2">
                  <span
                    className={`flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      b.status === "SUCCESS" ? "bg-green-100 text-green-700" : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    {b.status === "SUCCESS" ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                    {b.status}
                  </span>
                  {b.errorMessage && <p className="mt-1 max-w-xs truncate text-[10px] text-rose-500">{b.errorMessage}</p>}
                </td>
                <td className="px-4 py-2 text-navy-700">{b.createdAt.toLocaleString("en-IN")}</td>
                <td className="px-4 py-2">
                  {b.status === "SUCCESS" ? (
                    <a
                      href={`/api/admin/database-backups/${b.filename}`}
                      className="flex w-fit items-center gap-1.5 rounded-lg border border-navy-200 px-2.5 py-1 text-xs font-medium text-navy-700 hover:bg-navy-50"
                    >
                      <Download size={12} />
                      Download
                    </a>
                  ) : (
                    <span className="text-navy-300">—</span>
                  )}
                </td>
                <td className="px-4 py-2">
                  {b.status === "SUCCESS" ? <RestoreBackupControl filename={b.filename} /> : <span className="text-navy-300">—</span>}
                </td>
              </tr>
            ))}
            {backups.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-navy-500">
                  No backups run yet.
                </td>
              </tr>
            )}
          </tbody>
          </table>
        </div>
      </div>

      <h2 className="mt-10 text-lg font-semibold text-navy-900">Database Restore History</h2>
      <p className="mt-1 text-sm text-navy-600">Every restore that has been run from a backup above, successful or not.</p>

      <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Restored from</th>
              <th className="px-4 py-2 font-medium">Triggered by</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {restores.map((r) => (
              <tr key={r.id} className="border-t border-navy-100">
                <td className="px-4 py-2 font-mono text-xs text-navy-900">{r.filename}</td>
                <td className="px-4 py-2 text-navy-700">{r.triggeredBy.name}</td>
                <td className="px-4 py-2">
                  <span
                    className={`flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      r.status === "SUCCESS" ? "bg-green-100 text-green-700" : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    {r.status === "SUCCESS" ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                    {r.status}
                  </span>
                  {r.errorMessage && <p className="mt-1 max-w-xs truncate text-[10px] text-rose-500">{r.errorMessage}</p>}
                </td>
                <td className="px-4 py-2 text-navy-700">{r.createdAt.toLocaleString("en-IN")}</td>
              </tr>
            ))}
            {restores.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                  No restores run yet.
                </td>
              </tr>
            )}
          </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
