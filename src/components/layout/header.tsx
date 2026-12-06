"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { Menu, X, ChevronDown, LayoutDashboard, LogIn, LogOut, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";

const REGISTRATION_OPTIONS = [
  { href: "/register/direct", label: "Direct Entry" },
  { href: "/register/referral", label: "Referral Entry" },
  { href: "/dashboard/register/re-registration", label: "Re-Registration" },
  { href: "/dashboard/register/member-created", label: "Register a Customer" },
];

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "Company" },
  { href: "/download", label: "Download" },
  { href: "/products", label: "Products" },
  { href: "/cricket", label: "Cricket" },
  { href: "/blood-bank", label: "Blood Bank" },
];

const TRAILING_NAV_LINKS = [
  { href: "/directors", label: "Directors" },
  { href: "/achievers", label: "Achievers" },
  { href: "/news-events", label: "News and Events" },
];

export function Header() {
  const { data: session, status } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [registrationOpen, setRegistrationOpen] = useState(false);
  const [mobileRegistrationOpen, setMobileRegistrationOpen] = useState(false);
  const registrationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (registrationRef.current && !registrationRef.current.contains(event.target as Node)) {
        setRegistrationOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-navy-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <nav className="hidden flex-wrap items-center gap-x-3.5 gap-y-1.5 xl:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap text-sm font-medium text-navy-600 hover:text-navy-900"
            >
              {link.label}
            </Link>
          ))}

          <div ref={registrationRef} className="relative">
            <button
              type="button"
              onClick={() => setRegistrationOpen((open) => !open)}
              className="flex items-center gap-1 whitespace-nowrap text-sm font-medium text-navy-600 hover:text-navy-900"
            >
              Registration
              <ChevronDown size={14} className={`transition-transform ${registrationOpen ? "rotate-180" : ""}`} />
            </button>
            {registrationOpen && (
              <div className="absolute left-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-navy-100 bg-white py-1.5 shadow-premium animate-scale-in">
                {REGISTRATION_OPTIONS.map((option) => (
                  <Link
                    key={option.href}
                    href={option.href}
                    onClick={() => setRegistrationOpen(false)}
                    className="block px-4 py-2 text-sm text-navy-700 hover:bg-navy-50 hover:text-navy-900"
                  >
                    {option.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {TRAILING_NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap text-sm font-medium text-navy-600 hover:text-navy-900"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center gap-3 xl:flex">
          {status === "authenticated" ? (
            <>
              <Link href={session.user.role === "SUPER_ADMIN" ? "/admin" : "/dashboard"}>
                <Button variant="ghost" size="sm" className="gap-1.5">
                  <LayoutDashboard size={16} />
                  Dashboard
                </Button>
              </Link>
              <Button
                variant="secondary"
                size="sm"
                className="gap-1.5"
                onClick={() => signOut({ callbackUrl: "/" })}
              >
                <LogOut size={16} />
                Log out
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm" className="gap-1.5">
                  <LogIn size={16} />
                  Log in
                </Button>
              </Link>
              <Link href="/register/direct">
                <Button variant="secondary" size="sm" className="gap-1.5">
                  <UserPlus size={16} />
                  Get started
                </Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-md p-2 text-navy-700 xl:hidden"
          onClick={() => setMobileOpen((open) => !open)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-navy-100 px-4 py-4 xl:hidden">
          <nav className="flex flex-col gap-3">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-navy-700"
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </Link>
            ))}

            <div>
              <button
                type="button"
                onClick={() => setMobileRegistrationOpen((open) => !open)}
                className="flex w-full items-center justify-between text-sm font-medium text-navy-700"
              >
                Registration
                <ChevronDown size={14} className={`transition-transform ${mobileRegistrationOpen ? "rotate-180" : ""}`} />
              </button>
              {mobileRegistrationOpen && (
                <div className="mt-2 flex flex-col gap-2 border-l border-navy-100 pl-3">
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
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-navy-700"
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </Link>
            ))}

            <div className="mt-2 flex flex-col gap-2">
              {status === "authenticated" ? (
                <>
                  <Link href={session.user.role === "SUPER_ADMIN" ? "/admin" : "/dashboard"}>
                    <Button variant="ghost" size="sm" className="w-full gap-1.5">
                      <LayoutDashboard size={16} />
                      Dashboard
                    </Button>
                  </Link>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full gap-1.5"
                    onClick={() => signOut({ callbackUrl: "/" })}
                  >
                    <LogOut size={16} />
                    Log out
                  </Button>
                </>
              ) : (
                <>
                  <Link href="/login">
                    <Button variant="ghost" size="sm" className="w-full gap-1.5">
                      <LogIn size={16} />
                      Log in
                    </Button>
                  </Link>
                  <Link href="/register/direct">
                    <Button variant="secondary" size="sm" className="w-full gap-1.5">
                      <UserPlus size={16} />
                      Get started
                    </Button>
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
