import Link from "next/link";
import { ArrowRight, FileBarChart } from "lucide-react";
import { WalletPage, requireWalletUser } from "@/components/wallet/wallet-page";
import { WALLET_REPORTS } from "@/components/wallet/report-list";

export default async function WalletReportsPage() {
  const user = await requireWalletUser("/dashboard/wallet/reports");

  return (
    <WalletPage user={user} title="Wallet Reports" description="Pick a report to view.">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {WALLET_REPORTS.map((r) => (
          <Link
            key={r.slug}
            href={`/dashboard/wallet/reports/${r.slug}`}
            className="card-hover group flex items-start gap-3 rounded-xl border border-navy-100 bg-white p-5 shadow-sm hover:border-navy-200"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
              <FileBarChart size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="flex items-center gap-1 text-sm font-semibold text-navy-900">
                {r.title}
                <ArrowRight size={14} className="text-navy-400 transition-transform group-hover:translate-x-0.5" />
              </h3>
              <p className="mt-1 text-xs text-navy-500">{r.info}</p>
            </div>
          </Link>
        ))}
      </div>
    </WalletPage>
  );
}
