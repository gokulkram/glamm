import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MarkWithdrawalPaidButton } from "@/components/admin/mark-withdrawal-paid-button";

export default async function PaymentProcessingPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/withdrawal-management/payment-processing");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const requests = await prisma.withdrawalRequest.findMany({
    where: { status: "APPROVED" },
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
        Approved requests awaiting payment. Transfer the amount outside this app, then mark it paid
        with the bank reference / UTR number.
      </p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Member</th>
              <th className="px-4 py-2 font-medium">Amount</th>
              <th className="px-4 py-2 font-medium">Bank account</th>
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
                <td className="px-4 py-2 text-xs text-navy-700">
                  {r.user.bankAccountDetail ? (
                    <>
                      {r.user.bankAccountDetail.accountHolder} · {r.user.bankAccountDetail.accountNumber} ·{" "}
                      {r.user.bankAccountDetail.ifscCode}
                      {!r.user.bankAccountDetail.isVerified && (
                        <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-700">
                          Not verified
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="text-rose-600">No bank account on file</span>
                  )}
                </td>
                <td className="px-4 py-2 text-right">
                  <MarkWithdrawalPaidButton requestId={r.id} />
                </td>
              </tr>
            ))}
            {requests.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                  No approved requests awaiting payment.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
