import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TicketResponseForm } from "@/components/support/ticket-response-form";
import { TicketStatusSelect } from "@/components/admin/ticket-status-select";

export default async function AdminTicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/tickets");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { id } = await params;
  const ticket = await prisma.supportTicket.findUnique({
    where: { id },
    include: { user: true, category: true, responses: { orderBy: { createdAt: "asc" } } },
  });

  if (!ticket) notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <Link href="/admin/tickets/all" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Member Support Tickets
      </Link>

      <div className="mt-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy-900">{ticket.subject}</h1>
        <TicketStatusSelect ticketId={ticket.id} status={ticket.status} />
      </div>
      <p className="mt-1 text-xs text-navy-500">
        From {ticket.user.memberId} · {ticket.type}
        {ticket.category ? ` · ${ticket.category.name}` : ""} · opened {ticket.createdAt.toLocaleDateString("en-IN")}
      </p>

      <div className="mt-6 space-y-3">
        <div className="rounded-lg border border-navy-100 bg-white p-4">
          <p className="text-sm text-navy-900">{ticket.message}</p>
        </div>
        {ticket.responses.map((response) => (
          <div key={response.id} className="rounded-lg border border-navy-100 bg-navy-50 p-4">
            <p className="text-sm text-navy-900">{response.message}</p>
            <p className="mt-1 text-xs text-navy-500">
              {response.createdAt.toLocaleDateString("en-IN")}
            </p>
          </div>
        ))}
      </div>

      <TicketResponseForm ticketId={ticket.id} />
    </div>
  );
}
