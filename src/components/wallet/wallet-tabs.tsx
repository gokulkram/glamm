"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/dashboard/wallet", label: "Wallet Overview" },
  { href: "/dashboard/wallet/earnings", label: "My Earnings" },
  { href: "/dashboard/wallet/withdrawal", label: "Withdrawal Wallet" },
  { href: "/dashboard/wallet/transactions", label: "Transaction History" },
  { href: "/dashboard/wallet/reports", label: "Wallet Reports" },
];

export function WalletTabs() {
  const pathname = usePathname();
  return (
    <nav className="mt-4 flex flex-wrap gap-1.5 border-b border-navy-100 pb-3">
      {TABS.map((t) => {
        const active = t.href === "/dashboard/wallet" ? pathname === t.href : pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              active ? "bg-navy-900 text-white shadow-sm" : "text-navy-600 hover:bg-navy-50 hover:text-navy-900"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
