import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { WITHDRAWAL_STATUS_LABEL, WITHDRAWAL_STATUS_STYLE } from "@/lib/withdrawal-calc";
import { MarkWithdrawalPaidButton } from "@/components/admin/mark-withdrawal-paid-button";
import { WithdrawalStepButton } from "@/components/admin/withdrawal-step-button";

const inr = (v: { toString(): string } | null) =>
  v === null ? "—" : `₹${Number(v).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default async function PaymentProcessingPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/withdrawal-management/payment-processing");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const requests = await prisma.withdrawalRequest.findMany({
    where: { status: { in: ["APPROVED", "PROCESSING"] } },
    include: {
      user: {
        select: { memberId: true, name: true, bankAccountDetail: true },
      },
    },
    orderBy: { decidedAt: "asc" },
  });

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/withdrawal-management" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Withdrawal Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Payment Processing</h1>
      <p className="mt-1 text-sm text-navy-600">
        Approved requests awaiting payment. Mark one as Processing when you start the transfer, send the{" "}
        <strong>net payable</strong> amount outside this app, then mark it paid with the bank reference / UTR number.
      </p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Member</th>
                <th className="px-4 py-2 text-right font-medium">Net payable</th>
                <th className="px-4 py-2 font-medium">Pay to</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => {
                const onFile = r.user.bankAccountDetail;
                const holder = r.bankAccountHolder ?? onFile?.accountHolder;
                const number = r.bankAccountNumber ?? onFile?.accountNumber;
                const ifsc = r.bankIfscCode ?? onFile?.ifscCode;
                const changedSince = onFile && r.bankAccountNumber && onFile.accountNumber !== r.bankAccountNumber;
                return (
                  <tr key={r.id} className="border-t border-navy-100 align-top">
                    <td className="px-4 py-2 text-navy-900">
                      {r.user.memberId} <span className="text-navy-400">· {r.user.name}</span>
                    </td>
                    <td className="px-4 py-2 text-right">
                      <p className="font-semibold text-navy-900">{inr(r.netPayableInr ?? r.amountInr)}</p>
                      <p className="text-[10px] text-navy-500">
                        of {inr(r.amountInr)} (charges {inr(r.chargesInr)}, TDS {inr(r.tdsInr)})
                      </p>
                    </td>
                    <td className="px-4 py-2 text-xs text-navy-700">
                      {number ? (
                        <>
                          {holder} · {number} · {ifsc}
                          {r.bankName && <span className="text-navy-500"> · {r.bankName}</span>}
                          {onFile && !onFile.isVerified && (
                            <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-700">Not verified</span>
                          )}
                          {changedSince && <p className="mt-1 text-[10px] text-amber-700">Bank details on file changed after this request.</p>}
                        </>
                      ) : (
                        <span className="text-rose-600">No bank account on file</span>
                      )}
                      {r.upiId && <p className="mt-1">UPI: {r.upiId}</p>}
                    </td>
                    <td className="px-4 py-2">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${WITHDRAWAL_STATUS_STYLE[r.status]}`}>
                        {WITHDRAWAL_STATUS_LABEL[r.status]}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right">
                      <div className="flex flex-col items-end gap-1">
                        {r.status === "APPROVED" && <WithdrawalStepButton requestId={r.id} next="PROCESSING" />}
                        <MarkWithdrawalPaidButton requestId={r.id} />
                      </div>
                    </td>
                  </tr>
                );
              })}
              {requests.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                    No approved requests awaiting payment.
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
