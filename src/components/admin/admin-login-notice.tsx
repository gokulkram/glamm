"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BellRing, ChevronRight, GitMerge, Hourglass, ImageUp, X } from "lucide-react";
import { getAdminAlertsAction } from "@/app/actions/admin-alerts";
import type { AdminAlert } from "@/lib/admin-alerts";

/** Set by the login form; the notice shows once, right after the admin signs in. */
export const JUST_LOGGED_IN_KEY = "dph:just-logged-in";

const ITEMS = [
  { key: "matching", title: "Matching Member", icon: GitMerge, color: "bg-blue-100 text-blue-700", unit: "paid member(s) waiting to be matched" },
  { key: "registrations", title: "Payment Pending", icon: Hourglass, color: "bg-amber-100 text-amber-700", unit: "registration(s) waiting for payment" },
  { key: "photos", title: "Image Approval", icon: ImageUp, color: "bg-rose-100 text-rose-700", unit: "photo(s) waiting for approval" },
] as const;

/** Pop-up on the admin's first page after login: what needs attention right now. */
export function AdminLoginNotice() {
  const [open, setOpen] = useState(false);
  const [alerts, setAlerts] = useState<AdminAlert[] | null>(null);

  useEffect(() => {
    if (sessionStorage.getItem(JUST_LOGGED_IN_KEY) !== "1") return;
    sessionStorage.removeItem(JUST_LOGGED_IN_KEY);
    setOpen(true);
    getAdminAlertsAction()
      .then((res) => setAlerts(res.ok ? res.alerts : []))
      .catch(() => setAlerts([]));
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  const byKey = new Map((alerts ?? []).map((a) => [a.key, a]));
  const total = ITEMS.reduce((t, i) => t + (byKey.get(i.key)?.count ?? 0), 0);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-sm"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-login-notice-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl animate-scale-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 bg-gradient-to-r from-navy-900 to-indigo-800 px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
              <BellRing size={20} />
            </span>
            <div>
              <h2 id="admin-login-notice-title" className="text-base font-semibold">
                Welcome back
              </h2>
              <p className="text-xs text-white/75">
                {alerts === null ? "Checking what needs your attention…" : total ? `${total} item(s) need your attention` : "All caught up"}
              </p>
            </div>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="divide-y divide-navy-50">
          {ITEMS.map((item) => {
            const alert = byKey.get(item.key);
            const count = alert?.count ?? 0;
            const Icon = item.icon;
            return (
              <Link
                key={item.key}
                href={alert?.href ?? "/admin/notifications"}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-navy-50"
              >
                <span className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${item.color}`}>
                  <Icon size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-navy-900">{item.title}</span>
                  <span className="block text-xs text-navy-500">
                    {alerts === null ? "Loading…" : count ? `${count} ${item.unit}` : "Nothing waiting"}
                  </span>
                </span>
                {alerts !== null && (
                  <span
                    className={`min-w-[2rem] rounded-full px-2 py-0.5 text-center text-sm font-bold ${
                      count ? "bg-rose-500 text-white" : "bg-green-100 text-green-700"
                    }`}
                  >
                    {count > 99 ? "99+" : count}
                  </span>
                )}
                <ChevronRight size={16} className="shrink-0 text-navy-300" />
              </Link>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-navy-100 bg-navy-50/60 px-5 py-3">
          <Link href="/admin/notifications" onClick={() => setOpen(false)} className="text-sm font-medium text-navy-700 underline">
            All notifications
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-navy-800"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
