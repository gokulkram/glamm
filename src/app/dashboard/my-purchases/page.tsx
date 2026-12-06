import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BackToDashboardLink } from "@/components/dashboard/back-to-dashboard-link";

const STATUS_BADGE: Record<string, string> = {
  PAID: "bg-green-100 text-green-700",
  CREATED: "bg-amber-100 text-amber-700",
  PENDING: "bg-amber-100 text-amber-700",
  FAILED: "bg-rose-100 text-rose-700",
  REFUNDED: "bg-purple-100 text-purple-700",
};

export default async function MyPurchasesPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/my-purchases");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [purchases, treePlacement, teamContacts] = await Promise.all([
    prisma.order.findMany({
      where: { userId: user.id, purpose: "PRODUCT_PURCHASE" },
      include: { entitlement: { include: { product: true } } },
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
      <h1 className="text-2xl font-semibold text-navy-900">My Purchase</h1>
      <p className="mt-1 text-sm text-navy-600">Every digital product you&apos;ve bought.</p>

      <div className="mt-6 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-premium">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {purchases.map((order) => (
              <tr key={order.id} className="border-t border-navy-100">
                <td className="px-4 py-3 text-navy-900">{order.entitlement?.product.name ?? "— (not selected yet)"}</td>
                <td className="px-4 py-3">
                  <Link href={`/orders/${order.id}`} className="text-navy-900 underline">
                    {order.orderNumber}
                  </Link>
                </td>
                <td className="px-4 py-3 font-semibold text-navy-900">₹{order.amount.toString()}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[order.status] ?? "bg-navy-100 text-navy-600"}`}>
                    {order.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-navy-700">{order.createdAt.toLocaleDateString("en-IN")}</td>
              </tr>
            ))}
            {purchases.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                  No purchases yet.{" "}
                  <Link href="/dashboard/products" className="underline">Browse the product gallery</Link>.
                </td>
              </tr>
            )}
          </tbody>
          </table>
        </div>
      </div>
    </MemberPageShell>
  );
}
