import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { getProductSalesHistory } from "@/lib/admin/product-management";

export default async function ProductSalesHistoryPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/products/sales-history");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const sales = await getProductSalesHistory();

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/products" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Digital Product Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Product Sales History</h1>
      <p className="mt-1 text-sm text-navy-600">Every completed product purchase, newest first.</p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Order</th>
              <th className="px-4 py-2 font-medium">Product</th>
              <th className="px-4 py-2 font-medium">Buyer</th>
              <th className="px-4 py-2 font-medium">Amount</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => (
              <tr key={s.id} className="border-t border-navy-100">
                <td className="px-4 py-2">
                  <Link href={`/orders/${s.orderId}`} className="text-navy-900 underline">
                    {s.order.orderNumber}
                  </Link>
                </td>
                <td className="px-4 py-2 text-navy-700">{s.product.name}</td>
                <td className="px-4 py-2 text-navy-700">
                  {s.user.memberId} <span className="text-navy-400">· {s.user.name}</span>
                </td>
                <td className="px-4 py-2 font-semibold text-navy-900">₹{s.order.amount.toString()}</td>
                <td className="px-4 py-2 text-navy-700">{s.order.status}</td>
                <td className="px-4 py-2 text-navy-700">{s.order.createdAt.toLocaleDateString("en-IN")}</td>
              </tr>
            ))}
            {sales.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-navy-500">
                  No product sales yet.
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
