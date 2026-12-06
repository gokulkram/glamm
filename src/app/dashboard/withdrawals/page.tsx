import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { CheckCircle2, Hourglass } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getWalletBalances } from "@/lib/wallet";
import { getWithdrawalChargeSettings } from "@/lib/withdrawals";
import { ensureWithdrawalBankFromProfile } from "@/lib/bank-details";
import { MEMBER_CANCELLABLE, WITHDRAWAL_STATUS_LABEL, WITHDRAWAL_STATUS_STYLE } from "@/lib/withdrawal-calc";
import { BankAccountForm } from "@/components/withdrawals/bank-account-form";
import { RequestWithdrawalForm } from "@/components/withdrawals/request-withdrawal-form";
import { CancelWithdrawalButton } from "@/components/withdrawals/cancel-withdrawal-button";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { getChatContacts } from "@/lib/chat";

export const dynamic = "force-dynamic";

const STATUS_HELP: [string, string][] = [
  ["PENDING", "Submitted, waiting for the admin"],
  ["UNDER_REVIEW", "The admin is checking it"],
  ["APPROVED", "Approved, payment will start"],
  ["PROCESSING", "Payment to your bank is in progress"],
  ["PAID", "Money sent — see the payment reference"],
  ["REJECTED", "Declined — see the reason"],
  ["CANCELLED", "You cancelled it"],
];

const inr = (v: { toString(): string } | number | null) =>
  v === null ? "—" : `₹${Number(v).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default async function WithdrawalsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/withdrawals");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const isMember = session.user.role === "MEMBER";
  const [{ bank: bankAccount, fromProfile }, requests, placement, teamContacts, balances, settings] = await Promise.all([
    // No withdrawal bank account yet? Take the Profile page's bank details (if filled in).
    ensureWithdrawalBankFromProfile(session.user.id),
    prisma.withdrawalRequest.findMany({ where: { userId: session.user.id }, orderBy: { createdAt: "desc" } }),
    prisma.treePlacement.findUnique({ where: { userId: session.user.id } }),
    isMember ? getChatContacts(session.user.id) : [],
    getWalletBalances(session.user.id),
    getWithdrawalChargeSettings(),
  ]);

  return (
    <MemberPageShell
      name={session.user.name}
      memberId={session.user.memberId}
      isMember={isMember}
      level={placement?.level ?? null}
      teamContacts={teamContacts}
    >
      <h1 className="text-2xl font-semibold text-navy-900">Withdrawal</h1>
      <p className="mt-1 text-sm text-navy-600">
        Request a withdrawal from your available balance. Confirm it with the OTP sent to your email. An admin
        reviews every request and pays it to your bank account.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-navy-900">Withdrawal request form</h2>
          <div className="mt-4">
            {!bankAccount ? (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                Add your bank account details first (on the right), or fill them in on your{" "}
                <a href="/dashboard/profile" className="font-medium underline">
                  Profile page
                </a>
                . They are used for every withdrawal.
              </p>
            ) : (
              <RequestWithdrawalForm
                memberId={session.user.memberId}
                memberName={session.user.name ?? ""}
                available={balances.available}
                bank={{
                  accountNumber: bankAccount.accountNumber,
                  accountHolder: bankAccount.accountHolder,
                  ifscCode: bankAccount.ifscCode,
                  bankName: bankAccount.bankName,
                  isVerified: bankAccount.isVerified,
                }}
                settings={settings}
              />
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-navy-900">Bank account details</h2>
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
            <p className="mt-1 text-xs text-navy-500">Same as your Profile page bank details — editing either one updates both.</p>
            <div className="mt-4">
              <BankAccountForm
                initial={
                  bankAccount
                    ? {
                        accountHolder: bankAccount.accountHolder,
                        accountNumber: bankAccount.accountNumber,
                        ifscCode: bankAccount.ifscCode,
                        bankName: bankAccount.bankName,
                      }
                    : null
                }
                fromProfile={fromProfile}
              />
            </div>
          </div>

          <div className="rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-navy-900">Withdrawal status</h2>
            <ul className="mt-3 space-y-2">
              {STATUS_HELP.map(([s, help]) => (
                <li key={s} className="flex items-center gap-2 text-xs text-navy-600">
                  <span className={`w-24 shrink-0 rounded-full px-2 py-0.5 text-center text-[10px] font-medium ${WITHDRAWAL_STATUS_STYLE[s]}`}>
                    {WITHDRAWAL_STATUS_LABEL[s]}
                  </span>
                  {help}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">Your withdrawal requests</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-navy-100 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-navy-50 text-left text-navy-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Requested</th>
                  <th className="px-4 py-2 text-right font-medium">Amount</th>
                  <th className="px-4 py-2 text-right font-medium">Charges</th>
                  <th className="px-4 py-2 text-right font-medium">TDS</th>
                  <th className="px-4 py-2 text-right font-medium">Net payable</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Details</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id} className="border-t border-navy-100">
                    <td className="px-4 py-2 text-navy-700">{r.createdAt.toLocaleDateString("en-IN")}</td>
                    <td className="px-4 py-2 text-right text-navy-900">{inr(r.amountInr)}</td>
                    <td className="px-4 py-2 text-right text-navy-600">{inr(r.chargesInr)}</td>
                    <td className="px-4 py-2 text-right text-navy-600">{inr(r.tdsInr)}</td>
                    <td className="px-4 py-2 text-right font-semibold text-navy-900">{inr(r.netPayableInr ?? r.amountInr)}</td>
                    <td className="px-4 py-2">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${WITHDRAWAL_STATUS_STYLE[r.status]}`}>
                        {WITHDRAWAL_STATUS_LABEL[r.status]}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-xs text-navy-500">
                      {r.status === "PAID"
                        ? `Ref: ${r.paymentReference ?? "—"}`
                        : r.status === "CANCELLED"
                          ? `Cancelled ${r.cancelledAt?.toLocaleDateString("en-IN") ?? ""}`
                          : r.decisionNote ?? (r.upiId ? `UPI: ${r.upiId}` : "—")}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {MEMBER_CANCELLABLE.includes(r.status) && <CancelWithdrawalButton requestId={r.id} />}
                    </td>
                  </tr>
                ))}
                {requests.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 text-center text-navy-500">
                      No withdrawal requests yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </MemberPageShell>
  );
}
