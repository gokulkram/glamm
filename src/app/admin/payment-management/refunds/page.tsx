import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const STATUS_STYLES: Record<string, string> = {
  REQUESTED: "bg-amber-100 text-amber-700",
  PROCESSED: "bg-green-100 text-green-700",
  FAILED: "bg-rose-100 text-rose-700",
};

export default async function RefundManagementPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/payment-management/refunds");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const refunds = await prisma.refund.findMany({
    include: { order: { include: { user: { select: { memberId: true, name: true } } } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/payment-management" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Payment Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Refund Management</h1>
      <p className="mt-1 text-sm text-navy-600">Every refund request and its outcome, across all orders.</p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Order</th>
              <th className="px-4 py-2 font-medium">Member</th>
              <th className="px-4 py-2 font-medium">Amount</th>
              <th className="px-4 py-2 font-medium">Reason</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Requested</th>
            </tr>
          </thead>
          <tbody>
            {refunds.map((r) => (
              <tr key={r.id} className="border-t border-navy-100">
                <td className="px-4 py-2">
                  <Link href={`/orders/${r.orderId}`} className="text-navy-900 underline">
                    {r.order.orderNumber}
                  </Link>
                </td>
                <td className="px-4 py-2 text-navy-700">
                  {r.order.user.memberId} <span className="text-navy-400">· {r.order.user.name}</span>
                </td>
                <td className="px-4 py-2 text-navy-700">₹{r.amount.toString()}</td>
                <td className="px-4 py-2 text-navy-700">{r.reason}</td>
                <td className="px-4 py-2">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${STATUS_STYLES[r.status] ?? "bg-navy-100 text-navy-600"}`}>
                    {r.status}
                  </span>
                </td>
                <td className="px-4 py-2 text-navy-700">{r.createdAt.toLocaleString("en-IN")}</td>
              </tr>
            ))}
            {refunds.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-navy-500">
                  No refunds requested yet.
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
