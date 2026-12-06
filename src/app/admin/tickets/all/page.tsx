import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

const STATUS_VALUES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"] as const;
const TYPE_VALUES = ["COMPLAINT", "QUERY", "DISPUTE", "FEEDBACK", "OTHER"] as const;

export default async function AdminTicketsAllPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; type?: string; recent?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/tickets");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { status, type, recent } = await searchParams;

  const where: Prisma.SupportTicketWhereInput = {};
  if (status === "ACTIVE") where.status = { in: ["OPEN", "IN_PROGRESS"] };
  else if (STATUS_VALUES.includes(status as (typeof STATUS_VALUES)[number])) {
    where.status = status as (typeof STATUS_VALUES)[number];
  }
  if (TYPE_VALUES.includes(type as (typeof TYPE_VALUES)[number])) {
    where.type = type as (typeof TYPE_VALUES)[number];
  }
  if (recent === "true") {
    const since = new Date();
    since.setDate(since.getDate() - 2);
    where.createdAt = { gte: since };
  }

  const tickets = await prisma.supportTicket.findMany({
    where,
    include: { user: true, category: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/tickets" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Support Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Member Support Tickets</h1>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Subject</th>
              <th className="px-4 py-2 font-medium">Member</th>
              <th className="px-4 py-2 font-medium">Type</th>
              <th className="px-4 py-2 font-medium">Category</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Opened</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((ticket) => (
              <tr key={ticket.id} className="border-t border-navy-100">
                <td className="px-4 py-2">
                  <Link href={`/admin/tickets/${ticket.id}`} className="text-navy-900 underline">
                    {ticket.subject}
                  </Link>
                </td>
                <td className="px-4 py-2 text-navy-700">{ticket.user.memberId}</td>
                <td className="px-4 py-2 text-navy-700">{ticket.type}</td>
                <td className="px-4 py-2 text-navy-700">{ticket.category?.name ?? "—"}</td>
                <td className="px-4 py-2 text-navy-700">{ticket.status}</td>
                <td className="px-4 py-2 text-navy-700">
                  {ticket.createdAt.toLocaleDateString("en-IN")}
                </td>
              </tr>
            ))}
            {tickets.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-navy-500">
                  No support tickets match this filter.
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
