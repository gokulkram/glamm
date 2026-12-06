"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChevronRight } from "lucide-react";
import { getAdminAlertsAction } from "@/app/actions/admin-alerts";
import type { AdminAlert } from "@/lib/admin-alerts";
import { ALERT_DOT } from "@/lib/admin-alert-styles";

const POLL_MS = 60_000;

/** Admin header bell: everything waiting for the admin, refreshed every minute. */
export function AdminNotificationBell() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [alerts, setAlerts] = useState<AdminAlert[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await getAdminAlertsAction();
        if (!cancelled && res.ok) setAlerts(res.alerts);
      } catch {
        // Server briefly unreachable (restart, network) — keep the last result and try again next poll.
      }
    }
    load();
    const id = setInterval(load, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [pathname]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const active = alerts.filter((a) => a.count > 0);
  const total = active.reduce((t, a) => t + a.count, 0);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Admin notifications"
        className="relative rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white"
      >
        <Bell size={20} />
        {total > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-navy-900">
            {total > 99 ? "99+" : total}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-96 overflow-hidden rounded-xl border border-navy-100 bg-white shadow-premium animate-scale-in">
          <div className="flex items-center justify-between border-b border-navy-100 px-4 py-2.5">
            <p className="text-sm font-semibold text-navy-900">Notifications</p>
            <span className="text-xs text-navy-500">{total} waiting</span>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {active.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-navy-400">All caught up — nothing waiting.</p>
            ) : (
              active.map((a) => (
                <Link
                  key={a.key}
                  href={a.href}
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-3 border-b border-navy-50 px-4 py-3 last:border-0 hover:bg-navy-50"
                >
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${ALERT_DOT[a.tone]}`} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-navy-900">{a.title}</span>
                      <span className="rounded-full bg-navy-100 px-2 py-0.5 text-[11px] font-bold text-navy-700">{a.count}</span>
                    </span>
                    <span className="mt-0.5 block text-xs text-navy-600">{a.message}</span>
                  </span>
                  <ChevronRight size={14} className="mt-1 shrink-0 text-navy-300" />
                </Link>
              ))
            )}
          </div>
          <Link
            href="/admin/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-navy-100 bg-navy-50/60 px-4 py-2.5 text-center text-sm font-medium text-navy-700 hover:bg-navy-100"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
