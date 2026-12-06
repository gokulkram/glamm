"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  Menu,
  X,
  ChevronDown,
  LayoutDashboard,
  LogIn,
  LogOut,
  UserPlus,
  Home,
  Building2,
  Download,
  BookOpen,
  Trophy,
  Droplet,
  Crown,
  Award,
  Newspaper,
  type LucideIcon,
} from "lucide-react";

// Both open the form in the right-hand panel of the login page.
const REGISTRATION_OPTIONS = [
  { href: "/login?form=direct", label: "Direct Entry" },
  { href: "/login?form=referral", label: "Referral Entry" },
];

type NavLink = { href: string; label: string; icon: LucideIcon; tone: keyof typeof TONES };

// Full class strings per colour (Tailwind needs them written out).
const TONES = {
  indigo: { icon: "bg-indigo-100 text-indigo-600", active: "bg-indigo-600 text-white", text: "text-indigo-700" },
  sky: { icon: "bg-sky-100 text-sky-600", active: "bg-sky-600 text-white", text: "text-sky-700" },
  teal: { icon: "bg-teal-100 text-teal-600", active: "bg-teal-600 text-white", text: "text-teal-700" },
  violet: { icon: "bg-violet-100 text-violet-600", active: "bg-violet-600 text-white", text: "text-violet-700" },
  green: { icon: "bg-green-100 text-green-600", active: "bg-green-600 text-white", text: "text-green-700" },
  rose: { icon: "bg-rose-100 text-rose-600", active: "bg-rose-600 text-white", text: "text-rose-700" },
  amber: { icon: "bg-amber-100 text-amber-600", active: "bg-amber-500 text-white", text: "text-amber-700" },
  purple: { icon: "bg-purple-100 text-purple-600", active: "bg-purple-600 text-white", text: "text-purple-700" },
  orange: { icon: "bg-orange-100 text-orange-600", active: "bg-orange-500 text-white", text: "text-orange-700" },
  pink: { icon: "bg-pink-100 text-pink-600", active: "bg-pink-600 text-white", text: "text-pink-700" },
} as const;

const NAV_LINKS: NavLink[] = [
  { href: "/", label: "Home", icon: Home, tone: "indigo" },
  { href: "/about", label: "Company", icon: Building2, tone: "sky" },
  { href: "/download", label: "Download", icon: Download, tone: "teal" },
  { href: "/products", label: "Products", icon: BookOpen, tone: "violet" },
  { href: "/cricket", label: "Cricket", icon: Trophy, tone: "green" },
  { href: "/blood-bank", label: "Blood Bank", icon: Droplet, tone: "rose" },
];

const TRAILING_NAV_LINKS: NavLink[] = [
  { href: "/directors", label: "Directors", icon: Crown, tone: "purple" },
  { href: "/achievers", label: "Achievers", icon: Award, tone: "orange" },
  { href: "/news-events", label: "News & Events", icon: Newspaper, tone: "pink" },
];

const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

/** One desktop menu item: coloured icon tile over its label. */
function NavItem({ link, active }: { link: NavLink; active: boolean }) {
  const t = TONES[link.tone];
  const Icon = link.icon;
  return (
    <Link
      href={link.href}
      className={`group flex flex-col items-center gap-1 rounded-xl px-2.5 py-1.5 transition-colors ${active ? "bg-white/20 shadow-sm ring-1 ring-white/30" : "hover:bg-white/10"}`}
    >
      <span
        className={`flex h-8 w-8 items-center justify-center rounded-lg shadow-sm transition-transform group-hover:-translate-y-0.5 ${active ? t.active : t.icon}`}
      >
        <Icon size={17} />
      </span>
      <span className={`whitespace-nowrap text-[11px] font-semibold ${active ? "text-white" : "text-white/85 group-hover:text-white"}`}>
        {link.label}
      </span>
    </Link>
  );
}

const Separator = () => <span aria-hidden="true" className="h-9 w-px shrink-0 bg-gradient-to-b from-transparent via-white/30 to-transparent" />;

export function Header() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [registrationOpen, setRegistrationOpen] = useState(false);
  const [mobileRegistrationOpen, setMobileRegistrationOpen] = useState(false);
  const registrationRef = useRef<HTMLDivElement>(null);
  const registrationActive = pathname.startsWith("/register") || pathname.startsWith("/dashboard/register");
  const onLoginPage = pathname === "/login";

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (registrationRef.current && !registrationRef.current.contains(event.target as Node)) {
        setRegistrationOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const dashboardHref = session?.user.role === "SUPER_ADMIN" ? "/admin" : "/dashboard";

  return (
    <header className="sticky top-0 z-40 shadow-lg shadow-purple-900/20">
      <div className="h-1 bg-gradient-to-r from-indigo-500 via-pink-500 to-amber-400" />
      <div className="flex w-full items-center justify-between gap-3 bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 px-4 py-2 sm:px-6 lg:px-10">
        <Link href="/" className="flex shrink-0 items-center" aria-label="Home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-mark.png" alt="" className="h-12 w-12 rounded-lg border-2 border-navy-800 bg-white p-0.5 shadow-[0_4px_14px_rgba(0,0,0,0.4)]" />
        </Link>

        <nav className="hidden items-center gap-1 xl:flex">
          {NAV_LINKS.map((link) => (
            <div key={link.href} className="flex items-center gap-1">
              <NavItem link={link} active={isActive(pathname, link.href)} />
              <Separator />
            </div>
          ))}

          <div ref={registrationRef} className="relative">
            <button
              type="button"
              onClick={() => setRegistrationOpen((open) => !open)}
              className={`group flex flex-col items-center gap-1 rounded-xl px-2.5 py-1.5 transition-colors ${
                registrationActive ? "bg-white/20 shadow-sm ring-1 ring-white/30" : "hover:bg-white/10"
              }`}
            >
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-lg shadow-sm transition-transform group-hover:-translate-y-0.5 ${
                  registrationActive ? TONES.amber.active : TONES.amber.icon
                }`}
              >
                <UserPlus size={17} />
              </span>
              <span className={`flex items-center gap-0.5 whitespace-nowrap text-[11px] font-semibold ${registrationActive ? "text-white" : "text-white/85 group-hover:text-white"}`}>
                Registration
                <ChevronDown size={12} className={`transition-transform ${registrationOpen ? "rotate-180" : ""}`} />
              </span>
            </button>
            {registrationOpen && (
              <div className="absolute left-1/2 top-full z-50 mt-2 w-56 -translate-x-1/2 overflow-hidden rounded-xl border border-amber-100 bg-white py-1.5 shadow-premium animate-scale-in">
                {REGISTRATION_OPTIONS.map((option, i) => (
                  <Link
                    key={option.href}
                    href={option.href}
                    scroll={!onLoginPage}
                    onClick={() => setRegistrationOpen(false)}
                    className={`block px-4 py-2 text-sm text-navy-700 hover:bg-amber-50 hover:text-navy-900 ${i > 0 ? "border-t border-navy-50" : ""}`}
                  >
                    {option.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {TRAILING_NAV_LINKS.map((link) => (
            <div key={link.href} className="flex items-center gap-1">
              <Separator />
              <NavItem link={link} active={isActive(pathname, link.href)} />
            </div>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center gap-2 xl:flex">
          {status === "authenticated" ? (
            <>
              <Link
                href={dashboardHref}
                className="flex items-center gap-1.5 rounded-xl border border-white/40 bg-white/10 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-white/20"
              >
                <LayoutDashboard size={16} /> Dashboard
              </Link>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:shadow-md"
              >
                <LogOut size={16} /> Log out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="flex items-center gap-1.5 rounded-xl border border-white/40 bg-white/10 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-white/20"
              >
                <LogIn size={16} /> Log in
              </Link>
              <Link
                href="/register/direct"
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 px-3.5 py-2 text-sm font-bold text-navy-950 shadow-sm hover:shadow-md"
              >
                <UserPlus size={16} /> Get started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-lg bg-white/15 p-2 text-white shadow-sm ring-1 ring-white/30 xl:hidden"
          onClick={() => setMobileOpen((open) => !open)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-b border-navy-100 bg-white px-4 py-3 xl:hidden">
          <nav className="flex flex-col divide-y divide-navy-100">
            {[...NAV_LINKS].map((link) => (
              <MobileItem key={link.href} link={link} active={isActive(pathname, link.href)} onClick={() => setMobileOpen(false)} />
            ))}

            <div className="py-2">
              <button
                type="button"
                onClick={() => setMobileRegistrationOpen((open) => !open)}
                className="flex w-full items-center gap-3 text-sm font-semibold text-navy-700"
              >
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${TONES.amber.icon}`}>
                  <UserPlus size={17} />
                </span>
                Registration
                <ChevronDown size={14} className={`ml-auto transition-transform ${mobileRegistrationOpen ? "rotate-180" : ""}`} />
              </button>
              {mobileRegistrationOpen && (
                <div className="ml-4 mt-2 flex flex-col gap-2 border-l-2 border-amber-200 pl-5">
                  {REGISTRATION_OPTIONS.map((option) => (
                    <Link
                      key={option.href}
                      href={option.href}
                      className="text-sm text-navy-600"
                      onClick={() => {
                        setMobileOpen(false);
                        setMobileRegistrationOpen(false);
                      }}
                    >
                      {option.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {TRAILING_NAV_LINKS.map((link) => (
              <MobileItem key={link.href} link={link} active={isActive(pathname, link.href)} onClick={() => setMobileOpen(false)} />
            ))}

            <div className="flex flex-col gap-2 pt-3">
              {status === "authenticated" ? (
                <>
                  <Link
                    href={dashboardHref}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-indigo-100 py-2 text-sm font-semibold text-indigo-700"
                  >
                    <LayoutDashboard size={16} /> Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={() => signOut({ callbackUrl: "/" })}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-2 text-sm font-semibold text-white"
                  >
                    <LogOut size={16} /> Log out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-indigo-100 py-2 text-sm font-semibold text-indigo-700"
                  >
                    <LogIn size={16} /> Log in
                  </Link>
                  <Link
                    href="/register/direct"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 py-2 text-sm font-semibold text-white"
                  >
                    <UserPlus size={16} /> Get started
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

function MobileItem({ link, active, onClick }: { link: NavLink; active: boolean; onClick: () => void }) {
  const t = TONES[link.tone];
  const Icon = link.icon;
  return (
    <Link href={link.href} onClick={onClick} className={`flex items-center gap-3 py-2 text-sm font-semibold ${active ? t.text : "text-navy-700"}`}>
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${active ? t.active : t.icon}`}>
        <Icon size={17} />
      </span>
      {link.label}
    </Link>
  );
}
