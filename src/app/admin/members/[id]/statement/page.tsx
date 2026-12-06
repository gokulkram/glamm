import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getMemberAccountStatement } from "@/lib/admin/member-management";

export default async function MemberStatementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session) redirect(`/login?callbackUrl=/admin/members/${id}/statement`);
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const member = await prisma.user.findUnique({ where: { id }, select: { name: true, memberId: true } });
  if (!member) notFound();

  const statement = await getMemberAccountStatement(id);
  const totalPoints = statement.silverPoints + statement.goldenPoints + statement.bonusPoints;

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href={`/admin/members/${id}`} className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        {member.name}
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Account Statement</h1>
      <p className="mt-1 text-sm text-navy-600">{member.memberId}</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Total received to date" value={`₹${statement.totalReceived.toLocaleString("en-IN")}`} />
        <SummaryCard label="Total points (Silver + Golden + Bonus)" value={totalPoints.toLocaleString("en-IN")} />
        <SummaryCard label="Orders placed" value={String(statement.orders.length)} />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Silver Points" value={statement.silverPoints.toLocaleString("en-IN")} small />
        <SummaryCard label="Golden Points" value={statement.goldenPoints.toLocaleString("en-IN")} small />
        <SummaryCard label="Bonus Points" value={statement.bonusPoints.toLocaleString("en-IN")} small />
      </div>

      <div className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">Payments received</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Transaction ID</th>
                <th className="px-4 py-2 font-medium">Date</th>
                <th className="px-4 py-2 font-medium">Amount</th>
                <th className="px-4 py-2 font-medium">Note</th>
              </tr>
            </thead>
            <tbody>
              {statement.payments.map((p) => (
                <tr key={p.id} className="border-t border-navy-100">
                  <td className="px-4 py-2 font-mono text-xs text-navy-700">{p.transactionId}</td>
                  <td className="px-4 py-2 text-navy-700">{p.transactionDate.toLocaleDateString("en-IN")}</td>
                  <td className="px-4 py-2 font-semibold text-navy-900">₹{Number(p.amount).toLocaleString("en-IN")}</td>
                  <td className="px-4 py-2 text-navy-500">{p.note ?? "—"}</td>
                </tr>
              ))}
              {statement.payments.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                    No payments recorded.
                  </td>
                </tr>
              )}
            </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">Orders</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Order</th>
                <th className="px-4 py-2 font-medium">Purpose</th>
                <th className="px-4 py-2 font-medium">Amount</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {statement.orders.map((o) => (
                <tr key={o.id} className="border-t border-navy-100">
                  <td className="px-4 py-2 text-navy-900">
                    <Link href={`/orders/${o.id}`} className="underline">
                      {o.orderNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-2 text-navy-700">{o.purpose}</td>
                  <td className="px-4 py-2 text-navy-700">₹{o.amount.toString()}</td>
                  <td className="px-4 py-2 text-navy-700">{o.status}</td>
                  <td className="px-4 py-2 text-navy-700">{o.createdAt.toLocaleDateString("en-IN")}</td>
                </tr>
              ))}
              {statement.orders.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                    No orders placed.
                  </td>
                </tr>
              )}
            </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="rounded-xl border border-navy-100 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-navy-500">{label}</p>
      <p className={`mt-1 font-bold text-navy-900 ${small ? "text-lg" : "text-2xl"}`}>{value}</p>
    </div>
  );
}
