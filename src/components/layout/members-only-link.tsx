"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Lock, LogIn, UserPlus, X } from "lucide-react";

/**
 * Footer link that only works for logged-in members. Visitors who are not logged in
 * see a "registered members only" message with Log in / Register buttons instead.
 */
export function MembersOnlyLink({
  href,
  loggedIn,
  feature,
  className,
  children,
}: {
  href: string;
  loggedIn: boolean;
  feature: string;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (loggedIn) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {children}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="members-only-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm animate-fade-in"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm overflow-hidden rounded-2xl bg-white text-left shadow-2xl animate-scale-in"
          >
            <div className="h-1.5 bg-gradient-to-r from-amber-400 via-pink-500 to-indigo-500" />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="absolute right-3 top-4 rounded-lg p-1 text-navy-400 hover:bg-navy-50 hover:text-navy-700"
            >
              <X size={18} />
            </button>
            <div className="p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg">
                <Lock size={22} />
              </div>
              <h2 id="members-only-title" className="mt-4 text-lg font-bold text-navy-900">
                Registered members only
              </h2>
              <p className="mt-1.5 text-sm text-navy-600">
                {feature} details are available only to registered members. Please log in to continue.
              </p>
              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <Link
                  href={`/login?callbackUrl=${encodeURIComponent(href)}`}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 px-4 py-2.5 text-sm font-bold text-white shadow hover:shadow-md"
                >
                  <LogIn size={16} /> Log in
                </Link>
                <Link
                  href="/register/direct"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-navy-200 px-4 py-2.5 text-sm font-semibold text-navy-700 hover:bg-navy-50"
                >
                  <UserPlus size={16} /> Register
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
