import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function AdminRepliesPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/tickets/admin-replies");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const admins = await prisma.user.findMany({ where: { role: "SUPER_ADMIN" }, select: { id: true, name: true, memberId: true } });
  const adminById = new Map(admins.map((a) => [a.id, a]));

  const responses = await prisma.ticketResponse.findMany({
    where: { responderId: { in: admins.map((a) => a.id) } },
    include: { ticket: { select: { id: true, subject: true, user: { select: { memberId: true, name: true } } } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/tickets" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Support Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Admin Replies</h1>
      <p className="mt-1 text-sm text-navy-600">Every reply an admin has sent, across all tickets, newest first.</p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Ticket</th>
              <th className="px-4 py-2 font-medium">Member</th>
              <th className="px-4 py-2 font-medium">Replied by</th>
              <th className="px-4 py-2 font-medium">Message</th>
              <th className="px-4 py-2 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {responses.map((r) => {
              const admin = adminById.get(r.responderId);
              return (
                <tr key={r.id} className="border-t border-navy-100">
                  <td className="px-4 py-2">
                    <Link href={`/admin/tickets/${r.ticket.id}`} className="text-navy-900 underline">
                      {r.ticket.subject}
                    </Link>
                  </td>
                  <td className="px-4 py-2 text-navy-700">
                    {r.ticket.user.memberId} <span className="text-navy-400">· {r.ticket.user.name}</span>
                  </td>
                  <td className="px-4 py-2 text-navy-700">{admin?.name ?? "—"}</td>
                  <td className="px-4 py-2 max-w-xs truncate text-navy-700">{r.message}</td>
                  <td className="px-4 py-2 text-navy-700">{r.createdAt.toLocaleString("en-IN")}</td>
                </tr>
              );
            })}
            {responses.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                  No admin replies recorded yet.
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
