"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LogOut,
  ArrowLeft,
  LayoutDashboard,
  Users,
  Package,
  Tags,
  Receipt,
  GitBranch,
  Coins,
  ShieldCheck,
  LifeBuoy,
  BarChart3,
  ScrollText,
  Settings,
  ShoppingBag,
  RotateCw,
  UserPlus,
  Share2,
  Network,
  CreditCard,
  Landmark,
  ShieldAlert,
} from "lucide-react";
import { AdminSidebar } from "@/components/dashboard/admin-sidebar";

// Icons must be looked up from a client-side map by name, not passed as
// component references from a server layout — functions aren't
// serializable across the server/client boundary in the App Router.
const ICONS = {
  LayoutDashboard,
  Users,
  Package,
  Tags,
  Receipt,
  GitBranch,
  Coins,
  ShieldCheck,
  LifeBuoy,
  BarChart3,
  ScrollText,
  Settings,
  ShoppingBag,
  RotateCw,
  UserPlus,
  Share2,
  Network,
  CreditCard,
  Landmark,
  ShieldAlert,
};

export type IconName = keyof typeof ICONS;

export type NavItem = { href: string; label: string; icon: IconName };

export function DashboardShell({
  navItems,
  userLabel,
  roleLabel,
  homeHref,
  children,
}: {
  navItems: NavItem[];
  userLabel: string;
  roleLabel: string;
  homeHref: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 border-b border-navy-100 bg-white/90 backdrop-blur">
        <div className="flex items-center gap-4 px-4 py-2 sm:px-6">
          <Link href={homeHref} className="flex shrink-0 items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo.png" alt="Digital Product Hub" className="h-9 w-auto" />
          </Link>

          {pathname !== homeHref && (
            <Link
              href={homeHref}
              className="flex shrink-0 items-center gap-1.5 rounded-lg border border-navy-200 px-3 py-1.5 text-sm font-medium text-navy-700 hover:bg-navy-50"
            >
              <ArrowLeft size={16} />
              Back
            </Link>
          )}

          <nav className="flex flex-1 items-center gap-1.5 overflow-x-auto px-1">
            {navItems.map((item) => {
              const active = pathname === item.href;
              const Icon = ICONS[item.icon];
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  aria-label={item.label}
                  className={`flex h-[4.5rem] w-20 shrink-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-center transition-all duration-150 ${
                    active ? "text-navy-900" : "text-navy-600 hover:text-navy-900"
                  }`}
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-lg border border-black bg-blue-50 text-black transition-colors ${
                      active ? "bg-blue-100 shadow-sm" : "hover:bg-blue-100"
                    }`}
                  >
                    <Icon size={24} />
                  </span>
                  <span className="line-clamp-2 w-full text-[10px] font-medium leading-tight">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden text-right text-sm leading-tight sm:block">
              <p className="font-medium text-navy-900">{userLabel}</p>
              <p className="text-xs text-navy-500">{roleLabel}</p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="rounded-lg p-2 text-navy-500 hover:bg-navy-50 hover:text-navy-900"
              aria-label="Log out"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>
      <div className="flex min-h-screen">
        <AdminSidebar />
        <main className="min-w-0 flex-1 bg-gradient-to-br from-indigo-50/70 via-white to-purple-50/50">{children}</main>
      </div>
    </div>
  );
}
