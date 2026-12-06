import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import type { Prisma } from "@prisma/client";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MemberStatusSelect } from "@/components/admin/member-status-select";
import { Button } from "@/components/ui/button";

const PAGE_SIZE = 20;

export default async function AdminAllMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; role?: string; page?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/members/all");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { q, status, role, page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  const where: Prisma.UserWhereInput = {
    ...(status ? { status: status as Prisma.UserWhereInput["status"] } : {}),
    ...(role ? { role: role as Prisma.UserWhereInput["role"] } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { memberId: { contains: q, mode: "insensitive" } },
            { mobile: { contains: q } },
          ],
        }
      : {}),
  };

  const [members, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.user.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function pageUrl(p: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (role) params.set("role", role);
    params.set("page", String(p));
    return `/admin/members/all?${params.toString()}`;
  }

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/members" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Member Management
      </Link>

      <div className="mt-3 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy-900">All Members</h1>
        <a
          href="/api/admin/export/members"
          className="text-sm font-medium text-navy-700 underline"
        >
          Export CSV
        </a>
      </div>

      <p className="mt-3 rounded-lg bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
        New registrations stay <strong>PENDING</strong> until their payment is completed, then activate automatically. See{" "}
        <Link href="/admin/waiting-payment" className="font-semibold underline">
          Pending Payment
        </Link>
        .
      </p>

      <form className="mt-4 flex flex-wrap gap-2" action="/admin/members/all">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search name, email, Member ID, mobile"
          className="w-64 rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <select name="status" defaultValue={status ?? ""} className="rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20">
          <option value="">Any status</option>
          <option value="PENDING">Pending</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="INACTIVE">Inactive</option>
        </select>
        <select name="role" defaultValue={role ?? ""} className="rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20">
          <option value="">Any role</option>
          <option value="MEMBER">Member</option>
          <option value="CUSTOMER">Customer</option>
          <option value="SUPER_ADMIN">Super Admin</option>
        </select>
        <Button type="submit">Filter</Button>
      </form>

      <p className="mt-3 text-sm text-navy-500">{total} member(s) found.</p>

      <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Member</th>
              <th className="px-4 py-2 font-medium">Role</th>
              <th className="px-4 py-2 font-medium">Joined</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member.id} className="border-t border-navy-100">
                <td className="px-4 py-2">
                  <p className="text-navy-900">{member.name}</p>
                  <p className="text-xs text-navy-500">
                    {member.memberId} · {member.email}
                  </p>
                </td>
                <td className="px-4 py-2 text-navy-700">{member.role}</td>
                <td className="px-4 py-2 text-navy-700">
                  {member.createdAt.toLocaleDateString("en-IN")}
                </td>
                <td className="px-4 py-2">
                  {member.role === "SUPER_ADMIN" ? (
                    <span className="text-xs text-navy-500">{member.status}</span>
                  ) : (
                    <MemberStatusSelect userId={member.id} status={member.status} />
                  )}
                </td>
                <td className="px-4 py-2 text-right">
                  <Link href={`/admin/members/${member.id}`} className="text-navy-700 underline">
                    View
                  </Link>
                </td>
              </tr>
            ))}
            {members.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                  No members match these filters.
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
            <Link href={pageUrl(page - 1)} className="text-navy-700 underline">
              ← Previous
            </Link>
          )}
          <span className="text-navy-500">
            Page {page} of {totalPages}
          </span>
          {page < totalPages && (
            <Link href={pageUrl(page + 1)} className="text-navy-700 underline">
              Next →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
