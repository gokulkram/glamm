import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { CheckCircle2, Hourglass } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BankAccountForm } from "@/components/withdrawals/bank-account-form";
import { RequestWithdrawalForm } from "@/components/withdrawals/request-withdrawal-form";
import { BackToDashboardLink } from "@/components/dashboard/back-to-dashboard-link";

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  APPROVED: "bg-blue-100 text-blue-700",
  REJECTED: "bg-rose-100 text-rose-700",
  PAID: "bg-green-100 text-green-700",
};

export default async function WithdrawalsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/withdrawals");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const [bankAccount, requests] = await Promise.all([
    prisma.bankAccountDetail.findUnique({ where: { userId: session.user.id } }),
    prisma.withdrawalRequest.findMany({ where: { userId: session.user.id }, orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <BackToDashboardLink />
      <h1 className="text-2xl font-semibold text-navy-900">Withdrawals</h1>
      <p className="mt-1 text-sm text-navy-600">
        Submit a withdrawal request against the bank account on file. Requests are reviewed and paid
        manually by an admin — there is no automatic transfer.
      </p>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-navy-900">Bank account on file</h2>
            {bankAccount && (
              <span
                className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium ${
                  bankAccount.isVerified ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                }`}
              >
                {bankAccount.isVerified ? <CheckCircle2 size={11} /> : <Hourglass size={11} />}
                {bankAccount.isVerified ? "Verified" : "Not yet verified"}
              </span>
            )}
          </div>
          <div className="mt-4">
            <BankAccountForm initial={bankAccount} />
          </div>
        </div>

        <div className="rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-navy-900">Request a withdrawal</h2>
          {!bankAccount ? (
            <p className="mt-3 text-sm text-navy-500">Add your bank account details first.</p>
          ) : (
            <div className="mt-4">
              <RequestWithdrawalForm />
            </div>
          )}
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">Your requests</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Amount</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Requested</th>
                <th className="px-4 py-2 font-medium">Note</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-t border-navy-100">
                  <td className="px-4 py-2 text-navy-900">₹{r.amountInr.toString()}</td>
                  <td className="px-4 py-2">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${STATUS_STYLES[r.status]}`}>{r.status}</span>
                  </td>
                  <td className="px-4 py-2 text-navy-700">{r.createdAt.toLocaleDateString("en-IN")}</td>
                  <td className="px-4 py-2 text-navy-500">
                    {r.status === "PAID" ? r.paymentReference ?? "—" : r.decisionNote ?? "—"}
                  </td>
                </tr>
              ))}
              {requests.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                    No withdrawal requests yet.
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
