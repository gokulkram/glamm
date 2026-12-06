import Link from "next/link";
import { Wallet as WalletIcon, CheckCircle2, Hourglass, Lock, ArrowRight } from "lucide-react";
import { getWalletBalances, getWalletTransactions, inr } from "@/lib/wallet";
import { WalletPage, requireWalletUser } from "@/components/wallet/wallet-page";
import { WalletTable, StatusBadge, fmtDate } from "@/components/wallet/wallet-table";

export const dynamic = "force-dynamic";

export default async function WalletOverviewPage() {
  const user = await requireWalletUser("/dashboard/wallet");
  const [b, transactions] = await Promise.all([getWalletBalances(user.id), getWalletTransactions(user.id)]);

  const cards = [
    { label: "Total balance", value: b.totalBalance, icon: WalletIcon, tone: "from-navy-900 to-indigo-800 text-white", hint: "All credits minus withdrawals already paid out" },
    { label: "Available", value: b.available, icon: CheckCircle2, tone: "bg-white text-navy-900", hint: "Total balance minus blocked amount — can be withdrawn" },
    { label: "Pending", value: b.pending, icon: Hourglass, tone: "bg-white text-navy-900", hint: `Earned, not yet credited — ${b.goldenPoints} Golden Point(s) not yet paid out` },
    { label: "Blocked", value: b.blocked, icon: Lock, tone: "bg-white text-navy-900", hint: "Held for withdrawal requests that are pending or approved" },
  ];

  return (
    <WalletPage user={user} title="Wallet Overview" description="Your balances at a glance, worked out from every credit and withdrawal on your account.">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c, i) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className={`rounded-2xl border border-navy-100 p-5 shadow-premium ${i === 0 ? `bg-gradient-to-br ${c.tone}` : c.tone}`}
            >
              <div className="flex items-center justify-between">
                <p className={`text-xs font-semibold uppercase tracking-wide ${i === 0 ? "text-white/80" : "text-navy-500"}`}>{c.label}</p>
                <Icon size={18} className={i === 0 ? "text-white/80" : "text-navy-400"} />
              </div>
              <p className="mt-2 text-2xl font-bold">{inr(c.value)}</p>
              <p className={`mt-1 text-xs ${i === 0 ? "text-white/70" : "text-navy-500"}`}>{c.hint}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">Recent transactions</h2>
        <Link href="/dashboard/wallet/transactions" className="flex items-center gap-1 text-sm font-medium text-navy-700 hover:text-navy-900">
          View all <ArrowRight size={14} />
        </Link>
      </div>
      <div className="mt-3">
        <WalletTable
          rows={transactions.slice(0, 5)}
          rowKey={(t) => t.id}
          empty="No wallet transactions yet."
          columns={[
            { header: "Date", cell: (t) => fmtDate(t.date) },
            { header: "Type", cell: (t) => t.type },
            {
              header: "Amount",
              align: "right",
              cell: (t) => (
                <span className={`font-semibold ${t.direction === "CREDIT" ? "text-green-700" : "text-navy-900"}`}>
                  {t.direction === "CREDIT" ? "+" : "−"}
                  {inr(t.amount)}
                </span>
              ),
            },
            { header: "Status", cell: (t) => <StatusBadge status={t.status} /> },
          ]}
        />
      </div>
    </WalletPage>
  );
}
