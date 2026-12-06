import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft, Info } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function IpRestrictionsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/security-administration/ip-restrictions");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const admins = await prisma.user.findMany({ where: { role: "SUPER_ADMIN" }, select: { id: true } });
  const byIp = await prisma.loginEvent.groupBy({
    by: ["ipAddress"],
    where: { userId: { in: admins.map((a) => a.id) } },
    _count: { ipAddress: true },
    orderBy: { _count: { ipAddress: "desc" } },
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <Link href="/admin/security-administration" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Security & Administration
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">IP Restrictions</h1>
      <div className="mt-3 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
        <Info size={16} className="mt-0.5 shrink-0" />
        <p>
          Reporting only — no IP is ever blocked. A mistaken allow-list entry could lock every admin
          out of this system with no normal way back in, so enforcement was deliberately left out.
        </p>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">IP address</th>
              <th className="px-4 py-2 font-medium">Admin logins from this IP</th>
            </tr>
          </thead>
          <tbody>
            {byIp.map((row) => (
              <tr key={row.ipAddress ?? "unknown"} className="border-t border-navy-100">
                <td className="px-4 py-2 font-mono text-navy-900">{row.ipAddress ?? "Unknown"}</td>
                <td className="px-4 py-2 text-navy-700">{row._count.ipAddress}</td>
              </tr>
            ))}
            {byIp.length === 0 && (
              <tr>
                <td colSpan={2} className="px-4 py-6 text-center text-navy-500">
                  No admin login IPs recorded yet.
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
