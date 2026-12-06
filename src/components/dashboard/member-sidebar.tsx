"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  UserCircle,
  Wallet,
  ShoppingBag,
  Share2,
  ListTree,
  GitBranch,
  Layers,
  Receipt,
  Landmark,
  TrendingUp,
  HelpCircle,
  Phone,
  Users,
  Award,
  Crown,
  ScrollText,
  FileBarChart,
} from "lucide-react";

const GROUPS = [
  {
    heading: "ACCOUNT",
    items: [
      { href: "/dashboard/profile", label: "My Profile", icon: UserCircle },
      { href: "/dashboard/wallet", label: "My Wallet", icon: Wallet },
      { href: "/dashboard/my-purchases", label: "My Purchases", icon: ShoppingBag },
      { href: "/dashboard/my-award", label: "My Award", icon: Award },
      { href: "/dashboard/point-terms", label: "Point Terms", icon: ScrollText },
      { href: "/dashboard/directors", label: "Directors", icon: Crown },
    ],
  },
  {
    heading: "NETWORK",
    items: [
      { href: "/dashboard/level-chart", label: "Application Levels", icon: ListTree },
      { href: "/dashboard/tree", label: "Genealogy Tree", icon: GitBranch },
      { href: "/dashboard/referrals", label: "My Referrals", icon: Share2 },
      { href: "/dashboard/tree-levels", label: "Level View", icon: Layers },
      { href: "/dashboard/my-team", label: "My Team", icon: Users },
    ],
  },
  {
    heading: "FINANCE",
    items: [
      { href: "/dashboard/transactions", label: "My Transactions", icon: Receipt },
      { href: "/dashboard/withdrawals", label: "Withdrawals", icon: Landmark },
      { href: "/dashboard/income", label: "Income Report", icon: TrendingUp },
      { href: "/dashboard/wallet/reports", label: "Wallet Reports", icon: FileBarChart },
    ],
  },
  {
    heading: "SUPPORT",
    items: [
      { href: "/dashboard/help", label: "Help Center", icon: HelpCircle },
      { href: "/dashboard/contact", label: "Contact Support", icon: Phone },
    ],
  },
];

export function MemberSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-60 shrink-0 flex-col gap-6 overflow-y-auto border-r border-navy-100 bg-white px-4 py-6 xl:flex">
      <Link
        href="/dashboard"
        className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
          pathname === "/dashboard" ? "bg-gradient-to-r from-navy-900 to-indigo-800 text-white" : "text-navy-700 hover:bg-navy-50"
        }`}
      >
        <LayoutDashboard size={16} />
        Dashboard
      </Link>

      {GROUPS.map((group) => (
        <div key={group.heading}>
          <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-navy-400">{group.heading}</p>
          <div className="mt-1 flex flex-col gap-0.5">
            {group.items.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active ? "bg-navy-50 text-navy-900" : "text-navy-600 hover:bg-navy-50 hover:text-navy-900"
                  }`}
                >
                  <Icon size={15} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}

      <div className="mt-auto rounded-xl bg-gradient-to-br from-indigo-600 to-purple-700 p-4 text-white">
        <Users size={20} />
        <p className="mt-2 text-sm font-semibold">Grow Your Network</p>
        <p className="mt-1 text-xs text-white/80">Help others join and earn more rewards.</p>
        <Link
          href="/dashboard/referrals"
          className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-white/15 px-3 py-2 text-xs font-medium transition-colors hover:bg-white/25"
        >
          Invite Now
        </Link>
      </div>
    </aside>
  );
}
