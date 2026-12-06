"use client";

import { useRouter } from "next/navigation";

const STATUS_BADGE: Record<string, string> = {
  PAID: "bg-green-100 text-green-700",
  ACTIVE: "bg-green-100 text-green-700",
  PENDING: "bg-amber-100 text-amber-700",
  CREATED: "bg-amber-100 text-amber-700",
  SUSPENDED: "bg-rose-100 text-rose-700",
  INACTIVE: "bg-navy-100 text-navy-600",
  FAILED: "bg-rose-100 text-rose-700",
  REFUNDED: "bg-purple-100 text-purple-700",
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[status] ?? "bg-navy-100 text-navy-600"}`}>
      {status}
    </span>
  );
}

export type RecentOrderRow = { id: string; orderNumber: string; amount: string; status: string };

export function RecentOrdersTable({ orders }: { orders: RecentOrderRow[] }) {
  const router = useRouter();

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
        <thead className="bg-navy-50 text-left text-navy-500">
          <tr>
            <th className="px-4 py-2 font-medium">Order</th>
            <th className="px-4 py-2 font-medium">Amount</th>
            <th className="px-4 py-2 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr
              key={order.id}
              onClick={() => router.push(`/orders/${order.id}`)}
              className="cursor-pointer border-t border-navy-100 hover:bg-navy-50"
            >
              <td className="px-4 py-2 text-navy-900">{order.orderNumber}</td>
              <td className="px-4 py-2 text-navy-700">₹{order.amount}</td>
              <td className="px-4 py-2">
                <StatusBadge status={order.status} />
              </td>
            </tr>
          ))}
        </tbody>
        </table>
      </div>
    </div>
  );
}
