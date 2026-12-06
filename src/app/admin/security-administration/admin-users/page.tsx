import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function AdminUsersPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/security-administration/admin-users");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const admins = await prisma.user.findMany({
    where: { role: "SUPER_ADMIN" },
    include: { createdByAdmin: { select: { memberId: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/security-administration" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Security & Administration
      </Link>

      <div className="mt-3 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy-900">Admin Users</h1>
        <Link href="/admin/security-administration/create-sub-admin" className="text-sm font-medium text-indigo-600 hover:text-indigo-800">
          + Create Sub Admin
        </Link>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Admin</th>
              <th className="px-4 py-2 font-medium">Email</th>
              <th className="px-4 py-2 font-medium">Type</th>
              <th className="px-4 py-2 font-medium">Created by</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Since</th>
            </tr>
          </thead>
          <tbody>
            {admins.map((a) => (
              <tr key={a.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">
                  {a.name} <span className="font-mono text-xs text-navy-400">{a.memberId}</span>
                </td>
                <td className="px-4 py-2 text-navy-700">{a.email}</td>
                <td className="px-4 py-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      a.isSubAdmin ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {a.isSubAdmin ? "Sub Admin" : "Super Admin"}
                  </span>
                </td>
                <td className="px-4 py-2 text-navy-700">{a.createdByAdmin?.name ?? "—"}</td>
                <td className="px-4 py-2 text-navy-700">{a.status}</td>
                <td className="px-4 py-2 text-navy-700">{a.createdAt.toLocaleDateString("en-IN")}</td>
              </tr>
            ))}
            {admins.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-navy-500">
                  No admin accounts found.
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
