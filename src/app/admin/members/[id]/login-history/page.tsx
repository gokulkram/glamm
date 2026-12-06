import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLoginHistory } from "@/lib/admin/member-management";

export default async function MemberLoginHistoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session) redirect(`/login?callbackUrl=/admin/members/${id}/login-history`);
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const member = await prisma.user.findUnique({ where: { id }, select: { name: true, memberId: true } });
  if (!member) notFound();

  const events = await getLoginHistory(id);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href={`/admin/members/${id}`} className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        {member.name}
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Login History</h1>
      <p className="mt-1 text-sm text-navy-600">{member.memberId}</p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Date &amp; time</th>
              <th className="px-4 py-2 font-medium">IP address</th>
              <th className="px-4 py-2 font-medium">Device / browser</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">{e.createdAt.toLocaleString("en-IN")}</td>
                <td className="px-4 py-2 font-mono text-xs text-navy-700">{e.ipAddress ?? "—"}</td>
                <td className="px-4 py-2 text-xs text-navy-500">{e.userAgent ?? "—"}</td>
              </tr>
            ))}
            {events.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-navy-500">
                  No recorded logins yet — this only tracks sign-ins after this feature was added.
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
