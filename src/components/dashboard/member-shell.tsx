"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Home,
  ShoppingBag,
  Phone,
  HelpCircle,
  UserCircle,
  Menu,
  X,
  LogOut,
  LifeBuoy,
  ShieldCheck,
  Download,
  Gift,
  Users,
  ChevronDown,
  Wallet,
  Trophy,
  Megaphone,
  Droplet,
  UserPlus,
  RefreshCw,
  Share2,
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

const MEMBER_NAV_ITEMS: NavEntry[] = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/dashboard/products", label: "Products", icon: ShoppingBag },
  {
    label: "Registration",
    icon: UserPlus,
    children: [
      { href: "/dashboard/register/referral", label: "Referral Registration", icon: Share2 },
      { href: "/dashboard/register/re-registration", label: "Re-Registration", icon: RefreshCw },
    ],
  },
  { href: "/dashboard/gift", label: "Gift", icon: Gift },
  { href: "/dashboard/announcements", label: "Announcements", icon: Megaphone },
  { href: "/dashboard/friends", label: "Friends", icon: Users },
  { href: "/dashboard/cricket", label: "Cricket", icon: Trophy },
  { href: "/dashboard/blood-bank", label: "Blood Bank", icon: Droplet },
  { href: "/dashboard/payments", label: "Payments", icon: Wallet },
  { href: "/dashboard/my-downloads", label: "Downloads", icon: Download },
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

/** One top-menu item: a bit narrower on laptop widths so all items fit, roomier on wide screens. */
const NAV_ITEM_CLASS =
  "group/nav flex min-w-[4.75rem] shrink-0 flex-col items-center gap-1 rounded-xl px-1 pb-0.5 pt-1.5 text-center 2xl:min-w-[5.25rem]";

const MOBILE_CHIP ="flex h-8 w-8 items-center justify-center rounded-xl ring-1";
const MOBILE_CHIP_IDLE = "bg-white/15 text-white ring-white/25";
const MOBILE_CHIP_ACTIVE = "bg-gradient-to-br from-gold-400 to-amber-500 text-navy-950 ring-gold-300/60";

/**
 * The icon tile + label used by every top-menu item (link or dropdown), on the
 * dark menu bar: every icon the same soft white on a translucent tile, and the
 * current page in the brand gold.
 */
function NavTile({ icon: Icon, label, active }: { icon: typeof Home; label: string; active: boolean }) {
  return (
    <>
      <span
        className={`flex h-11 w-11 items-center justify-center rounded-2xl ring-1 transition-all duration-200 ${
          active
            ? "bg-gradient-to-br from-gold-400 to-amber-500 text-navy-950 shadow-lg shadow-amber-500/30 ring-gold-300/60"
            : "bg-white/15 text-white ring-white/25 group-hover/nav:-translate-y-0.5 group-hover/nav:bg-white/25"
        }`}
      >
        <Icon size={21} strokeWidth={active ? 2.25 : 1.9} />
      </span>
      <span
        className={`w-full whitespace-nowrap text-[9.5px] uppercase leading-tight tracking-tight ${
          active ? "font-semibold text-amber-200" : "font-medium text-white/85 group-hover/nav:text-white"
        }`}
      >
        {label}
      </span>
      <span className={`h-1 w-1 rounded-full bg-gold-400 transition-opacity ${active ? "opacity-100" : "opacity-0"}`} />
    </>
  );
}

function DesktopNavGroup({ group, active }: { group: NavGroup; active: boolean }) {
  const [open, setOpen] = useState(false);
  // The nav bar scrolls sideways (overflow-x-auto), which would clip a normal
  // absolutely-positioned dropdown — so it's placed with fixed coordinates instead.
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const Icon = group.icon;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (ref.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    function place() {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (rect) setPos({ top: rect.bottom + 8, left: Math.min(rect.left, window.innerWidth - 248) });
    }
    function close() {
      setOpen(false);
    }
    place();
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        title={group.label}
        className={NAV_ITEM_CLASS}
      >
        <NavTile icon={Icon} label={group.label} active={active || open} />
      </button>
      {open && pos && createPortal(
        <div
          ref={menuRef}
          role="menu"
          style={{ top: pos.top, left: pos.left }}
          className="fixed z-50 w-60 overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-b from-purple-700 to-violet-800 p-1.5 shadow-xl shadow-purple-950/40 animate-scale-in"
        >
          {group.children.map((child) => (
            <Link
              key={child.href}
              href={child.href}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/15 hover:text-white"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-amber-200 ring-1 ring-white/20">
                <child.icon size={15} />
              </span>
              {child.label}
            </Link>
          ))}
        </div>,
        document.body,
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
      <header className="sticky top-0 z-20 border-b border-white/10 bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 shadow-lg shadow-purple-900/25">
        <div className="flex h-16 w-full items-center gap-4 px-4 sm:px-6 xl:h-[5.25rem] lg:px-10">
          <Link href="/dashboard" className="flex shrink-0 items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-mark.png" alt="Digital Product Hub" className="h-12 w-12 rounded-lg border-2 border-navy-800 bg-white p-0.5 shadow-[0_4px_14px_rgba(0,0,0,0.4)] xl:h-16 xl:w-16" />
          </Link>

          <nav className="ml-2 hidden flex-1 items-center gap-0 overflow-x-auto px-1 py-1 [scrollbar-width:none] xl:flex">
            {NAV_ITEMS.map((item, index) => {
              // Thin vertical divider between items; spacing grows on wide screens.
              const separator = index > 0 && (
                <span
                  aria-hidden
                  className="mx-0.5 h-10 w-px shrink-0 bg-gradient-to-b from-transparent via-white/30 to-transparent 2xl:mx-2.5"
                />
              );
              if (isNavGroup(item)) {
                const groupActive = item.children.some((c) => c.href === pathname);
                return (
                  <Fragment key={item.label}>
                    {separator}
                    <DesktopNavGroup group={item} active={groupActive} />
                  </Fragment>
                );
              }
              const active = pathname === item.href;
              return (
                <Fragment key={item.href}>
                  {separator}
                  <Link
                    href={item.href}
                    title={item.label}
                    aria-label={item.label}
                    aria-current={active ? "page" : undefined}
                    className={NAV_ITEM_CLASS}
                  >
                    <NavTile icon={item.icon} label={item.label} active={active} />
                  </Link>
                </Fragment>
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
                className="h-8 w-8 rounded-full object-cover ring-2 ring-gold-400/70"
              />
              {/* On laptop widths the name gives way so every menu item fits; the photo stays. */}
              <p className="text-sm font-medium text-white xl:hidden 2xl:block">{userLabel}</p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white"
              aria-label="Log out"
            >
              <LogOut size={18} />
            </button>
            <button
              className="rounded-lg p-1.5 text-white hover:bg-white/10 xl:hidden"
              onClick={() => setMobileOpen((open) => !open)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav className="flex flex-col gap-1 border-t border-white/10 p-3 xl:hidden">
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
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-sm font-medium uppercase ${
                        groupActive ? "bg-white/15 text-amber-200" : "text-white hover:bg-white/10"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className={`${MOBILE_CHIP} ${groupActive ? MOBILE_CHIP_ACTIVE : MOBILE_CHIP_IDLE}`}>
                          <Icon size={16} />
                        </span>
                        {item.label}
                      </span>
                      <ChevronDown size={14} className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
                    </button>
                    {expanded && (
                      <div className="ml-7 mt-1 flex flex-col gap-1 border-l border-white/25 pl-3">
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
                                childActive ? "bg-white/15 text-amber-200" : "text-white/85 hover:bg-white/10 hover:text-white"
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
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-sm font-medium uppercase ${
                    active ? "bg-white/15 text-amber-200" : "text-white hover:bg-white/10"
                  }`}
                >
                  <span className={`${MOBILE_CHIP} ${active ? MOBILE_CHIP_ACTIVE : MOBILE_CHIP_IDLE}`}>
                    <Icon size={16} />
                  </span>
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      <div className="flex">
        {audience === "member" && <MemberSidebar />}
        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[1920px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
