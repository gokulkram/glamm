import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { RecentOrdersTable } from "@/components/dashboard/recent-orders-table";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BackToDashboardLink } from "@/components/dashboard/back-to-dashboard-link";

export default async function RecentOrdersPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/recent-orders");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [orders, treePlacement, teamContacts] = await Promise.all([
    prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
  ]);

  return (
    <MemberPageShell
      name={user.name}
      memberId={user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <BackToDashboardLink />
      <h1 className="text-2xl font-semibold text-navy-900">Recent orders</h1>
      <p className="mt-1 text-sm text-navy-600">Every order on your account.</p>

      {orders.length === 0 ? (
        <p className="mt-6 text-sm text-navy-600">No orders yet.</p>
      ) : (
        <div className="mt-6">
          <RecentOrdersTable
            orders={orders.map((order) => ({
              id: order.id,
              orderNumber: order.orderNumber,
              amount: order.amount.toString(),
              status: order.status,
            }))}
          />
        </div>
      )}
    </MemberPageShell>
  );
}
