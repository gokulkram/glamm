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
  Scale,
  ImageUp,
  Gift,
  Hourglass,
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
  Scale,
  ImageUp,
  Gift,
  Hourglass,
};

export type IconName = keyof typeof ICONS;

export type NavItem = { href: string; label: string; icon: IconName; badge?: number };

export function DashboardShell({
  navItems,
  userLabel,
  roleLabel,
  homeHref,
  headerActions,
  children,
}: {
  navItems: NavItem[];
  userLabel: string;
  roleLabel: string;
  homeHref: string;
  /** Extra controls shown before the user name, e.g. the admin notification bell. */
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 border-b border-navy-800 bg-navy-900 backdrop-blur">
        <div className="flex items-center gap-4 px-4 py-2 sm:px-6">
          <Link href={homeHref} className="flex shrink-0 items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-mark.png" alt="Digital Product Hub" className="h-11 w-11 rounded-lg border-2 border-navy-800 bg-white p-0.5 shadow-[0_4px_14px_rgba(0,0,0,0.4)]" />
          </Link>

          {pathname !== homeHref && (
            <Link
              href={homeHref}
              className="flex shrink-0 items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-sm font-medium text-white/80 hover:bg-white/10"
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
                    active ? "text-white" : "text-white/60 hover:text-white"
                  }`}
                >
                  <span
                    className={`relative flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-white/10 text-white transition-colors ${
                      active ? "bg-white/25 shadow-sm" : "hover:bg-white/20"
                    }`}
                  >
                    <Icon size={24} />
                    {item.badge ? (
                      <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-navy-900">
                        {item.badge > 99 ? "99+" : item.badge}
                      </span>
                    ) : null}
                  </span>
                  <span className="line-clamp-2 w-full text-[10px] font-medium leading-tight">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            {headerActions}
            <div className="hidden text-right text-sm leading-tight sm:block">
              <p className="font-medium text-white">{userLabel}</p>
              <p className="text-xs text-white/60">{roleLabel}</p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white"
              aria-label="Log out"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>
      <div className="flex min-h-screen">
        <AdminSidebar />
        <main className="min-w-0 flex-1 bg-gradient-to-br from-indigo-50/70 via-white to-purple-50/50">
          <div className="mx-auto w-full max-w-[1920px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
