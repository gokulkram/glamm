import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import type { WithdrawalStatus } from "@prisma/client";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { WITHDRAWAL_STATUS_LABEL, WITHDRAWAL_STATUS_STYLE } from "@/lib/withdrawal-calc";
import { WithdrawalDecisionButtons } from "@/components/admin/withdrawal-decision-buttons";
import { WithdrawalStepButton } from "@/components/admin/withdrawal-step-button";

const STATUS_VALUES = ["PENDING", "UNDER_REVIEW", "APPROVED", "PROCESSING", "PAID", "REJECTED", "CANCELLED"] as const;

const inr = (v: { toString(): string } | null) =>
  v === null ? "—" : `₹${Number(v).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default async function WithdrawalRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/withdrawal-management/requests");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { status } = await searchParams;
  const statusFilter = STATUS_VALUES.includes(status as WithdrawalStatus) ? (status as WithdrawalStatus) : undefined;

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
      <p className="mt-1 text-sm text-navy-600">
        Pending → Under Review → Approved → Processing → Paid. Reject is possible until a request is paid; members can
        cancel while it is pending or under review.
      </p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        <FilterLink href="/admin/withdrawal-management/requests" active={!statusFilter} label="All" />
        {STATUS_VALUES.map((s) => (
          <FilterLink key={s} href={`/admin/withdrawal-management/requests?status=${s}`} active={statusFilter === s} label={WITHDRAWAL_STATUS_LABEL[s]!} />
        ))}
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Member</th>
                <th className="px-4 py-2 text-right font-medium">Amount</th>
                <th className="px-4 py-2 text-right font-medium">Charges + TDS</th>
                <th className="px-4 py-2 text-right font-medium">Net payable</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Requested</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-t border-navy-100 align-top">
                  <td className="px-4 py-2 text-navy-900">
                    {r.user.memberId} <span className="text-navy-400">· {r.user.name}</span>
                    {r.note && <p className="text-xs text-navy-500">{r.note}</p>}
                    {r.otpVerifiedAt && <p className="text-[10px] text-green-700">OTP verified</p>}
                  </td>
                  <td className="px-4 py-2 text-right text-navy-700">{inr(r.amountInr)}</td>
                  <td className="px-4 py-2 text-right text-navy-500">
                    {inr(r.chargesInr)} + {inr(r.tdsInr)}
                  </td>
                  <td className="px-4 py-2 text-right font-semibold text-navy-900">{inr(r.netPayableInr ?? r.amountInr)}</td>
                  <td className="px-4 py-2">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${WITHDRAWAL_STATUS_STYLE[r.status]}`}>
                      {WITHDRAWAL_STATUS_LABEL[r.status]}
                    </span>
                    {r.decisionNote && <p className="mt-1 text-[10px] text-navy-400">{r.decisionNote}</p>}
                  </td>
                  <td className="px-4 py-2 text-navy-700">{r.createdAt.toLocaleDateString("en-IN")}</td>
                  <td className="px-4 py-2 text-right">
                    <div className="flex flex-col items-end gap-1">
                      {r.status === "PENDING" && <WithdrawalStepButton requestId={r.id} next="UNDER_REVIEW" />}
                      {(r.status === "PENDING" || r.status === "UNDER_REVIEW") && <WithdrawalDecisionButtons requestId={r.id} />}
                      {(r.status === "APPROVED" || r.status === "PROCESSING") && (
                        <Link href="/admin/withdrawal-management/payment-processing" className="text-xs font-medium text-indigo-600 underline">
                          Go to payment processing
                        </Link>
                      )}
                      {(r.status === "APPROVED" || r.status === "PROCESSING") && <WithdrawalDecisionButtons requestId={r.id} rejectOnly />}
                    </div>
                  </td>
                </tr>
              ))}
              {requests.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-navy-500">
                    No withdrawal requests match this filter.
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

function FilterLink({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      className={`rounded-full px-3 py-1 text-xs font-medium ${active ? "bg-navy-900 text-white" : "bg-navy-50 text-navy-600 hover:bg-navy-100"}`}
    >
      {label}
    </Link>
  );
}
