import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NewTicketForm } from "@/components/support/new-ticket-form";

export default async function MySupportPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/support");

  const [tickets, categories, entitlements] = await Promise.all([
    prisma.supportTicket.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.supportCategory.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.downloadEntitlement.findMany({
      where: { userId: session.user.id },
      select: { product: { select: { id: true, name: true } } },
    }),
  ]);
  const products = [...new Map(entitlements.map((e) => [e.product.id, e.product])).values()];

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Support tickets</h1>

      <div className="mt-6 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-navy-900">New ticket</h2>
        <div className="mt-3">
          <NewTicketForm categories={categories} products={products} />
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">My tickets</h2>
        {tickets.length === 0 ? (
          <p className="mt-2 text-sm text-navy-600">No tickets yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {tickets.map((ticket) => (
              <li key={ticket.id} className="rounded-lg border border-navy-100 bg-white p-4">
                <Link href={`/dashboard/support/${ticket.id}`} className="font-medium text-navy-900 underline">
                  {ticket.subject}
                </Link>
                <p className="mt-1 text-xs text-navy-500">
                  {ticket.status} · {ticket.createdAt.toLocaleDateString("en-IN")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
