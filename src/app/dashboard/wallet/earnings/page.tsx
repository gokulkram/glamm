import { getWalletCredits, inr } from "@/lib/wallet";
import { WalletPage, requireWalletUser } from "@/components/wallet/wallet-page";
import { WalletTable, StatusBadge, fmtDate } from "@/components/wallet/wallet-table";

export const dynamic = "force-dynamic";

export default async function MyEarningsWalletPage() {
  const user = await requireWalletUser("/dashboard/wallet/earnings");
  const credits = await getWalletCredits(user.id);
  const total = credits.reduce((t, c) => t + c.amount, 0);

  return (
    <WalletPage user={user} title="My Earnings Wallet" description="Every income credited to your wallet.">
      <WalletTable
        rows={credits}
        rowKey={(c) => c.id}
        empty="No earnings credited yet."
        columns={[
          { header: "Income type", cell: (c) => <span className="font-medium text-navy-900">{c.type}</span> },
          { header: "Amount", align: "right", cell: (c) => <span className="font-semibold text-green-700">{inr(c.amount)}</span> },
          { header: "Date", cell: (c) => fmtDate(c.date) },
          { header: "Status", cell: (c) => <StatusBadge status={c.status} /> },
        ]}
        footer={
          <tr>
            <td className="px-4 py-3 font-semibold text-navy-900">Total earnings</td>
            <td className="px-4 py-3 text-right font-bold text-green-700">{inr(total)}</td>
            <td colSpan={2} />
          </tr>
        }
      />
    </WalletPage>
  );
}
