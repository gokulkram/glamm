import { getWalletTransactions, inr } from "@/lib/wallet";
import { WalletPage, requireWalletUser } from "@/components/wallet/wallet-page";
import { WalletTable, StatusBadge, fmtDate } from "@/components/wallet/wallet-table";

export const dynamic = "force-dynamic";

export default async function WalletTransactionHistoryPage() {
  const user = await requireWalletUser("/dashboard/wallet/transactions");
  const transactions = await getWalletTransactions(user.id);

  return (
    <WalletPage user={user} title="Transaction History" description="Every credit and withdrawal on your wallet, newest first.">
      <WalletTable
        rows={transactions}
        rowKey={(t) => t.id}
        empty="No wallet transactions yet."
        columns={[
          { header: "Transaction ID", cell: (t) => <span className="font-mono text-xs text-navy-900">{t.ref}</span> },
          { header: "Date", cell: (t) => fmtDate(t.date) },
          {
            header: "Type",
            cell: (t) => (
              <span>
                {t.type}{" "}
                <span className={`text-xs ${t.direction === "CREDIT" ? "text-green-700" : "text-navy-500"}`}>
                  ({t.direction === "CREDIT" ? "Credit" : "Debit"})
                </span>
              </span>
            ),
          },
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
    </WalletPage>
  );
}
