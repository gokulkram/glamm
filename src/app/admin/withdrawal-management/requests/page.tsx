import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { WithdrawalDecisionButtons } from "@/components/admin/withdrawal-decision-buttons";

const STATUS_VALUES = ["PENDING", "APPROVED", "REJECTED", "PAID"] as const;

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  APPROVED: "bg-blue-100 text-blue-700",
  REJECTED: "bg-rose-100 text-rose-700",
  PAID: "bg-green-100 text-green-700",
};

export default async function WithdrawalRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/withdrawal-management/requests");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { status } = await searchParams;
  const statusFilter = STATUS_VALUES.includes(status as (typeof STATUS_VALUES)[number])
    ? (status as (typeof STATUS_VALUES)[number])
    : undefined;

  const requests = await prisma.withdrawalRequest.findMany({
    where: statusFilter ? { status: statusFilter } : undefined,
    include: { user: { select: { memberId: true, name: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/withdrawal-management" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Withdrawal Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Withdrawal Requests</h1>
      <p className="mt-1 text-sm text-navy-600">Approve, reject, or review requests. Payment itself happens on the Payment Processing page.</p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Member</th>
              <th className="px-4 py-2 font-medium">Amount</th>
              <th className="px-4 py-2 font-medium">Note</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Requested</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">
                  {r.user.memberId} <span className="text-navy-400">· {r.user.name}</span>
                </td>
                <td className="px-4 py-2 text-navy-700">₹{r.amountInr.toString()}</td>
                <td className="px-4 py-2 text-navy-500">{r.note ?? "—"}</td>
                <td className="px-4 py-2">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${STATUS_STYLES[r.status]}`}>{r.status}</span>
                  {r.decisionNote && <p className="mt-1 text-[10px] text-navy-400">{r.decisionNote}</p>}
                </td>
                <td className="px-4 py-2 text-navy-700">{r.createdAt.toLocaleDateString("en-IN")}</td>
                <td className="px-4 py-2">{r.status === "PENDING" && <WithdrawalDecisionButtons requestId={r.id} />}</td>
              </tr>
            ))}
            {requests.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-navy-500">
                  No withdrawal requests match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
