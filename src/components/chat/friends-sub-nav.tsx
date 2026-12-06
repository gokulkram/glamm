"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getPendingIncomingCountAction } from "@/app/actions/chat";

const POLL_INTERVAL_MS = 10_000;

const TABS = [
  { href: "/dashboard/friends", label: "Home" },
  { href: "/dashboard/friends/requests", label: "Friend Requests" },
  { href: "/dashboard/friends/suggestions", label: "Suggestions" },
  { href: "/dashboard/friends/all", label: "All Friends" },
  { href: "/dashboard/friends/birthdays", label: "Birthday Reminders" },
  { href: "/dashboard/friends/lists", label: "Custom Lists" },
];

export function FriendsSubNav() {
  const pathname = usePathname();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const result = await getPendingIncomingCountAction();
      if (!cancelled && result.ok) setPendingCount(result.count);
    }
    load();
    const interval = setInterval(load, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1">
      {TABS.map((tab) => {
        const active = tab.href === "/dashboard/friends" ? pathname === tab.href : pathname?.startsWith(tab.href);
        const isRequestsTab = tab.href === "/dashboard/friends/requests";
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              active
                ? "border-transparent bg-gradient-to-r from-navy-900 to-indigo-800 text-white shadow-sm"
                : "border-navy-200 bg-navy-50 text-navy-700 hover:bg-navy-100 hover:text-navy-900"
            }`}
          >
            {tab.label}
            {isRequestsTab && pendingCount > 0 && (
              <span className="flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-medium text-white">
                {pendingCount > 9 ? "9+" : pendingCount}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}
