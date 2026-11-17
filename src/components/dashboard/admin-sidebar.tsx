"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Package,
  Tags,
  Network,
  Share2,
  GitBranch,
  Layers,
  GitFork,
  IndianRupee,
  Wallet,
  Landmark,
  ArrowRightLeft,
  BarChart3,
  ShieldCheck,
  Settings,
  ShieldAlert,
  TrendingUp,
  Megaphone,
  FileImage,
} from "lucide-react";

const GROUPS = [
  {
    heading: "MANAGE",
    items: [
      { href: "/admin/members", label: "Members", icon: Users },
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/categories", label: "Categories", icon: Tags },
      { href: "/admin/announcements", label: "Announcements", icon: Megaphone },
      { href: "/admin/plans", label: "Plans", icon: FileImage },
    ],
  },
  {
    heading: "NETWORK",
    items: [
      { href: "/admin/genealogy", label: "Genealogy", icon: Network },
      { href: "/admin/genealogy/direct-referrals", label: "Direct Referrals", icon: Share2 },
      { href: "/admin/tree", label: "Network View", icon: GitBranch },
      { href: "/admin/genealogy/levels", label: "Level View", icon: Layers },
      { href: "/admin/genealogy/complete-tree", label: "Complete Tree", icon: GitFork },
    ],
  },
  {
    heading: "FINANCE",
    items: [
      { href: "/admin/reports/revenue", label: "Income", icon: IndianRupee },
      { href: "/admin/payment-management", label: "E-Wallet", icon: Wallet },
      { href: "/admin/withdrawal-management", label: "Withdrawals", icon: Landmark },
      { href: "/admin/withdrawal-management/payment-processing", label: "Payouts", icon: ArrowRightLeft },
      { href: "/admin/orders", label: "Transactions", icon: ArrowRightLeft },
    ],
  },
  {
    heading: "ADMINISTRATION",
    items: [
      { href: "/admin/reports", label: "Reports", icon: BarChart3 },
      { href: "/admin/members/all", label: "KYC & Verification", icon: ShieldCheck },
      { href: "/admin/settings", label: "Settings", icon: Settings },
      { href: "/admin/security-administration", label: "Security", icon: ShieldAlert },
    ],
  },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-60 shrink-0 flex-col gap-6 overflow-y-auto border-r border-navy-100 bg-white px-4 py-6 lg:flex">
      <Link
        href="/admin"
        className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
          pathname === "/admin" ? "bg-gradient-to-r from-navy-900 to-indigo-800 text-white" : "text-navy-700 hover:bg-navy-50"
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
        <TrendingUp size={20} />
        <p className="mt-2 text-sm font-semibold">Grow Your Network</p>
        <p className="mt-1 text-xs text-white/80">Earn more income &amp; rewards.</p>
        <Link
          href="/admin/genealogy"
          className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-white/15 px-3 py-2 text-xs font-medium transition-colors hover:bg-white/25"
        >
          View Plan
        </Link>
      </div>
    </aside>
  );
}
