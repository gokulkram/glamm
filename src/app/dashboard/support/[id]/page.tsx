import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TicketResponseForm } from "@/components/support/ticket-response-form";

export default async function MyTicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const { id } = await params;
  const ticket = await prisma.supportTicket.findUnique({
    where: { id },
    include: { responses: { orderBy: { createdAt: "asc" } } },
  });

  if (!ticket) notFound();
  if (ticket.userId !== session.user.id && session.user.role !== "SUPER_ADMIN") {
    redirect("/dashboard/support");
  }

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">{ticket.subject}</h1>
      <p className="mt-1 text-xs text-navy-500">
        {ticket.status} · opened {ticket.createdAt.toLocaleDateString("en-IN")}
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
