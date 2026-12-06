import { redirect } from "next/navigation";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { Prisma } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { RefundButton } from "@/components/admin/refund-button";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ registrationPaid?: string; purpose?: string; status?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/orders");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { registrationPaid, purpose, status } = await searchParams;

  let where: Prisma.OrderWhereInput = {};
  if (registrationPaid === "true") {
    where = { purpose: { startsWith: "REGISTRATION_" }, status: "PAID" };
  } else if (registrationPaid === "false") {
    where = { purpose: { startsWith: "REGISTRATION_" }, status: { not: "PAID" } };
  } else {
    if (purpose === "REGISTRATION") where.purpose = { startsWith: "REGISTRATION_" };
    else if (purpose === "PRODUCT") where.purpose = "PRODUCT_PURCHASE";
    if (status === "PAID") where.status = "PAID";
    else if (status === "FAILED") where.status = "FAILED";
    else if (status === "PENDING") where.status = { in: ["CREATED", "PENDING"] };
  }

  const orders = await prisma.order.findMany({
    where,
    include: { user: true, refunds: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy-900">Orders &amp; payments</h1>
        <a href="/api/admin/export/orders" className="text-sm font-medium text-navy-700 underline">
          Export CSV
        </a>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Order</th>
              <th className="px-4 py-2 font-medium">Member</th>
              <th className="px-4 py-2 font-medium">Amount</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-t border-navy-100">
                <td className="px-4 py-2">
                  <Link href={`/orders/${order.id}`} className="text-navy-900 underline">
                    {order.orderNumber}
                  </Link>
                </td>
                <td className="px-4 py-2 text-navy-700">{order.user.memberId}</td>
                <td className="px-4 py-2 text-navy-700">₹{order.amount.toString()}</td>
                <td className="px-4 py-2 text-navy-700">{order.status}</td>
                <td className="px-4 py-2 text-right">
                  {order.status === "PAID" && order.refunds.length === 0 ? (
                    <RefundButton orderId={order.id} />
                  ) : order.refunds.length > 0 ? (
                    <span className="text-xs text-navy-500">
                      Refund: {order.refunds[order.refunds.length - 1]!.status}
                    </span>
                  ) : null}
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                  No orders yet.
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
