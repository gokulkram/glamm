"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/dashboard/blood-bank", label: "Home" },
  { href: "/dashboard/blood-bank/find", label: "Find Donors" },
  { href: "/dashboard/blood-bank/requests", label: "Blood Requests" },
  { href: "/dashboard/blood-bank/my-requests", label: "My Requests" },
];

export function BloodBankSubNav() {
  const pathname = usePathname();

  return (
    <div className="flex gap-1 overflow-x-auto border-b border-navy-100">
      {TABS.map((tab) => {
        const active = tab.href === "/dashboard/blood-bank" ? pathname === tab.href : pathname?.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`shrink-0 whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              active ? "border-navy-900 text-navy-900" : "border-transparent text-navy-500 hover:text-navy-800"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
