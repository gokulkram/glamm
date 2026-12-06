"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Home,
  ShoppingBag,
  GitBranch,
  Layers,
  ListTree,
  Phone,
  HelpCircle,
  UserCircle,
  Menu,
  X,
  LogOut,
  LifeBuoy,
  ShieldCheck,
  FileText,
  Download,
  Gift,
  Users,
  ChevronDown,
  Wallet,
  Trophy,
  Megaphone,
} from "lucide-react";
import { MemberSidebar } from "@/components/dashboard/member-sidebar";
import { NotificationBell } from "@/components/dashboard/notification-bell";

const HEARTBEAT_INTERVAL_MS = 30_000;

type NavLink = { href: string; label: string; icon: typeof Home };
type NavGroup = { label: string; icon: typeof Home; children: NavLink[] };
type NavEntry = NavLink | NavGroup;

function isNavGroup(item: NavEntry): item is NavGroup {
  return "children" in item;
}

const LEVEL_VIEW_CHILDREN: NavLink[] = [
  { href: "/dashboard/level-chart", label: "Level Chart", icon: ListTree },
  { href: "/dashboard/tree", label: "Tree View", icon: GitBranch },
  { href: "/dashboard/tree-levels", label: "Tree Levels", icon: Layers },
  { href: "/dashboard/my-team", label: "My Team", icon: Users },
];

const MEMBER_NAV_ITEMS: NavEntry[] = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/dashboard/products", label: "Products", icon: ShoppingBag },
  { label: "Level View", icon: ListTree, children: LEVEL_VIEW_CHILDREN },
  { href: "/dashboard/gift", label: "Gift", icon: Gift },
  { href: "/dashboard/announcements", label: "Announcements", icon: Megaphone },
  { href: "/dashboard/friends", label: "Friends", icon: Users },
  { href: "/dashboard/cricket", label: "Cricket", icon: Trophy },
  { href: "/dashboard/payments", label: "Payments", icon: Wallet },
  { href: "/terms", label: "Terms", icon: FileText },
  { href: "/download", label: "Plan Downloads", icon: Download },
  { href: "/dashboard/contact", label: "Contact", icon: Phone },
  { href: "/dashboard/help", label: "Help", icon: HelpCircle },
];

const CUSTOMER_NAV_ITEMS: NavEntry[] = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/dashboard/products", label: "Products", icon: ShoppingBag },
  { href: "/dashboard/support", label: "Support", icon: LifeBuoy },
  { href: "/dashboard/privacy", label: "Privacy", icon: ShieldCheck },
  { href: "/contact", label: "Contact", icon: Phone },
  { href: "/dashboard/help", label: "Help", icon: HelpCircle },
  { href: "/dashboard/profile", label: "My Profile", icon: UserCircle },
];

function DesktopNavGroup({ group, active }: { group: NavGroup; active: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const Icon = group.icon;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
          active
            ? "bg-gradient-to-r from-navy-900 to-indigo-800 text-white shadow-sm"
            : "text-navy-600 hover:bg-navy-50 hover:text-navy-900"
        }`}
      >
        <Icon size={16} />
        {group.label}
        <ChevronDown size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-xl border border-navy-100 bg-white py-1.5 shadow-premium animate-scale-in">
          {group.children.map((child) => (
            <Link
              key={child.href}
              href={child.href}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-4 py-2 text-sm text-navy-700 hover:bg-navy-50 hover:text-navy-900"
            >
              <child.icon size={15} />
              {child.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function MemberShell({
  userLabel,
  photoUrl,
  audience = "member",
  children,
}: {
  userLabel: string;
  photoUrl: string | null;
  audience?: "member" | "customer";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileGroupOpen, setMobileGroupOpen] = useState<string | null>(null);
  const NAV_ITEMS = audience === "customer" ? CUSTOMER_NAV_ITEMS : MEMBER_NAV_ITEMS;

  useEffect(() => {
    function ping() {
      fetch("/api/presence/heartbeat", { method: "POST" }).catch(() => {});
    }
    ping();
    const interval = setInterval(ping, HEARTBEAT_INTERVAL_MS);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-navy-100 bg-white/80 shadow-sm backdrop-blur">
        <div className="flex h-16 w-full items-center gap-4 px-4 sm:px-6 lg:px-10">
          <Link href="/dashboard" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo.png" alt="Digital Product Hub" className="h-9 w-auto" />
          </Link>

          <nav className="ml-4 hidden flex-1 flex-wrap items-center gap-1 xl:flex">
            {NAV_ITEMS.map((item) => {
              if (isNavGroup(item)) {
                const groupActive = item.children.some((c) => c.href === pathname);
                return <DesktopNavGroup key={item.label} group={item} active={groupActive} />;
              }
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-gradient-to-r from-navy-900 to-indigo-800 text-white shadow-sm"
                      : "text-navy-600 hover:bg-navy-50 hover:text-navy-900"
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            {audience === "member" && <NotificationBell />}
            <div className="hidden items-center gap-2 sm:flex">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoUrl ?? "/avatars/default-avatar.svg"}
                alt=""
                className="h-8 w-8 rounded-full border border-navy-100 object-cover"
              />
              <p className="text-sm font-medium text-navy-900">{userLabel}</p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="rounded-lg p-2 text-navy-500 hover:bg-navy-50 hover:text-navy-900"
              aria-label="Log out"
            >
              <LogOut size={18} />
            </button>
            <button
              className="text-navy-700 xl:hidden"
              onClick={() => setMobileOpen((open) => !open)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav className="flex flex-col gap-1 border-t border-navy-100 p-3 xl:hidden">
            {NAV_ITEMS.map((item) => {
              if (isNavGroup(item)) {
                const groupActive = item.children.some((c) => c.href === pathname);
                const expanded = mobileGroupOpen === item.label;
                const Icon = item.icon;
                return (
                  <div key={item.label}>
                    <button
                      type="button"
                      onClick={() => setMobileGroupOpen(expanded ? null : item.label)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                        groupActive ? "bg-navy-50 text-navy-900" : "text-navy-600 hover:bg-navy-50"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Icon size={16} />
                        {item.label}
                      </span>
                      <ChevronDown size={14} className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
                    </button>
                    {expanded && (
                      <div className="mt-1 flex flex-col gap-1 border-l border-navy-100 pl-4">
                        {item.children.map((child) => {
                          const childActive = pathname === child.href;
                          return (
                            <Link
                              key={child.href}
                              href={child.href}
                              onClick={() => {
                                setMobileOpen(false);
                                setMobileGroupOpen(null);
                              }}
                              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                                childActive ? "bg-navy-50 text-navy-900" : "text-navy-600 hover:bg-navy-50"
                              }`}
                            >
                              <child.icon size={16} />
                              {child.label}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                    active ? "bg-navy-50 text-navy-900" : "text-navy-600 hover:bg-navy-50"
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      <div className="flex">
        {audience === "member" && <MemberSidebar />}
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
