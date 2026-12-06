import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const STATUS_STYLES: Record<string, string> = {
  REJECTED: "bg-rose-100 text-rose-700",
  PAID: "bg-green-100 text-green-700",
  CANCELLED: "bg-navy-100 text-navy-600",
};

export default async function WithdrawalHistoryPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/withdrawal-management/history");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const requests = await prisma.withdrawalRequest.findMany({
    where: { status: { in: ["PAID", "REJECTED", "CANCELLED"] } },
    include: { user: { select: { memberId: true, name: true } } },
    orderBy: { updatedAt: "desc" },
    take: 200,
  });

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/withdrawal-management" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Withdrawal Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Withdrawal History</h1>
      <p className="mt-1 text-sm text-navy-600">Every closed request — paid, rejected or cancelled — newest first.</p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Member</th>
              <th className="px-4 py-2 font-medium">Amount</th>
              <th className="px-4 py-2 font-medium">Outcome</th>
              <th className="px-4 py-2 font-medium">Detail</th>
              <th className="px-4 py-2 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">
                  {r.user.memberId} <span className="text-navy-400">· {r.user.name}</span>
                </td>
                <td className="px-4 py-2 text-navy-700">₹{r.amountInr.toString()}</td>
                <td className="px-4 py-2">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${STATUS_STYLES[r.status]}`}>{r.status}</span>
                </td>
                <td className="px-4 py-2 text-xs text-navy-500">
                  {r.status === "PAID"
                    ? `${r.paymentReference ?? ""}${r.netPayableInr ? ` · net paid ₹${r.netPayableInr.toString()}` : ""}`
                    : r.status === "CANCELLED"
                      ? "Cancelled by member"
                      : r.decisionNote ?? "—"}
                </td>
                <td className="px-4 py-2 text-navy-700">{(r.paidAt ?? r.cancelledAt ?? r.decidedAt ?? r.updatedAt).toLocaleDateString("en-IN")}</td>
              </tr>
            ))}
            {requests.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                  No completed withdrawal requests yet.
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
