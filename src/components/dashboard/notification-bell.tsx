"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { getNotificationsAction, markNotificationsReadAction } from "@/app/actions/notifications";

const POLL_INTERVAL_MS = 10_000;

type NotificationItem = { id: string; title: string; message: string; link: string | null; createdAt: string; read: boolean };

function timeAgo(iso: string): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const result = await getNotificationsAction();
      if (cancelled || !result.ok) return;
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
    }
    load();
    const interval = setInterval(load, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleToggle() {
    const next = !open;
    setOpen(next);
    if (next && unreadCount > 0) {
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      await markNotificationsReadAction();
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Notifications"
        className="relative rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-medium text-white ring-2 ring-purple-600">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-navy-100 bg-white shadow-premium animate-scale-in">
          <div className="border-b border-navy-100 px-4 py-2">
            <p className="text-sm font-semibold text-navy-900">Notifications</p>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-navy-400">No notifications yet.</p>
            ) : (
              notifications.map((notification) => {
                const href = notification.link;
                const body = (
                  <div className={`px-4 py-3 text-left ${!notification.read ? "bg-indigo-50/50" : ""}`}>
                    <p className="text-sm font-medium text-navy-900">{notification.title}</p>
                    <p className="mt-0.5 text-xs text-navy-600">{notification.message}</p>
                    <p className="mt-1 text-[10px] text-navy-400">{timeAgo(notification.createdAt)}</p>
                  </div>
                );
                return href ? (
                  <Link
                    key={notification.id}
                    href={href}
                    onClick={() => setOpen(false)}
                    className="block border-b border-navy-50 last:border-0 hover:bg-navy-50"
                  >
                    {body}
                  </Link>
                ) : (
                  <div key={notification.id} className="border-b border-navy-50 last:border-0">
                    {body}
                  </div>
                );
              })
            )}
          </div>
          <Link
            href="/dashboard/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-navy-100 px-4 py-2 text-center text-xs font-semibold text-indigo-700 hover:bg-navy-50"
          >
            See all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
