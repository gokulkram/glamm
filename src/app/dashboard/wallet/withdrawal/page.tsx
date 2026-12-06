import Link from "next/link";
import { getWalletBalances, inr } from "@/lib/wallet";
import { WalletPage, requireWalletUser } from "@/components/wallet/wallet-page";

export const dynamic = "force-dynamic";

export default async function WithdrawalWalletPage() {
  const user = await requireWalletUser("/dashboard/wallet/withdrawal");
  const b = await getWalletBalances(user.id);

  const rows = [
    { label: "Total balance", value: b.totalBalance },
    { label: "Less: pending withdrawal requests", value: -b.pendingWithdrawals },
    { label: "Less: approved, awaiting payout", value: -b.approvedWithdrawals },
  ];

  return (
    <WalletPage user={user} title="Withdrawal Wallet" description="How much you can withdraw right now.">
      <div className="max-w-xl rounded-2xl border border-navy-100 bg-white p-6 shadow-premium">
        <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Available withdrawal amount</p>
        <p className="mt-1 text-4xl font-bold text-navy-900">{inr(b.available)}</p>

        <dl className="mt-5 space-y-2 border-t border-navy-100 pt-4 text-sm">
          {rows.map((r) => (
            <div key={r.label} className="flex justify-between">
              <dt className="text-navy-600">{r.label}</dt>
              <dd className={`font-medium ${r.value < 0 ? "text-rose-600" : "text-navy-900"}`}>
                {r.value < 0 ? `−${inr(-r.value)}` : inr(r.value)}
              </dd>
            </div>
          ))}
          <div className="flex justify-between border-t border-navy-100 pt-2 font-semibold">
            <dt className="text-navy-900">Available to withdraw</dt>
            <dd className="text-navy-900">{inr(b.available)}</dd>
          </div>
        </dl>

        <Link
          href="/dashboard/withdrawals"
          className="mt-6 inline-block rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-navy-800"
        >
          Request a withdrawal
        </Link>
        <p className="mt-2 text-xs text-navy-500">Withdrawals are paid to your verified bank account after admin approval.</p>
      </div>
    </WalletPage>
  );
}
