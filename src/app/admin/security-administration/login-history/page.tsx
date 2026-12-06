import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function AdminLoginHistoryPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/security-administration/login-history");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const events = await prisma.loginEvent.findMany({
    where: { user: { role: "SUPER_ADMIN" } },
    include: { user: { select: { memberId: true, name: true, isSubAdmin: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/security-administration" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Security & Administration
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Login History</h1>
      <p className="mt-1 text-sm text-navy-600">Every successful admin sign-in, newest first.</p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Admin</th>
              <th className="px-4 py-2 font-medium">IP address</th>
              <th className="px-4 py-2 font-medium">User agent</th>
              <th className="px-4 py-2 font-medium">Date &amp; time</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">
                  {e.user.name} <span className="font-mono text-xs text-navy-400">{e.user.memberId}</span>
                  {e.user.isSubAdmin && (
                    <span className="ml-2 rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-medium text-purple-700">Sub Admin</span>
                  )}
                </td>
                <td className="px-4 py-2 font-mono text-xs text-navy-700">{e.ipAddress ?? "—"}</td>
                <td className="px-4 py-2 max-w-sm truncate text-xs text-navy-500">{e.userAgent ?? "—"}</td>
                <td className="px-4 py-2 text-navy-700">{e.createdAt.toLocaleString("en-IN")}</td>
              </tr>
            ))}
            {events.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                  No admin logins recorded yet.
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
