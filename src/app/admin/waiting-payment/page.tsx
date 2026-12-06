import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Hourglass } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AUTO_DEACTIVATE_DAYS, REGISTRATION_TYPE_LABELS, WAITING_PAYMENT_WHERE, autoDeactivateAt } from "@/lib/waiting-payment";
import { PendingRegistrationControls } from "@/components/admin/pending-registration-controls";
import { PaymentLinkActions } from "@/components/admin/payment-link-actions";

const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Whole calendar days (India time) between `date` and now: yesterday = 1, even if under 24 hours ago. */
function calendarDaysAgo(date: Date, now: number) {
  const dayNumber = (ms: number) => Math.floor((ms + IST_OFFSET_MS) / DAY_MS);
  return dayNumber(now) - dayNumber(date.getTime());
}

export default async function WaitingForPaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/waiting-payment");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { type } = await searchParams;
  const typeFilter = type && type in REGISTRATION_TYPE_LABELS ? type : undefined;

  const [orders, byType] = await Promise.all([
    prisma.order.findMany({
      where: { ...WAITING_PAYMENT_WHERE, ...(typeFilter ? { purpose: typeFilter } : {}) },
      include: {
        user: { select: { id: true, memberId: true, name: true, mobile: true, status: true } },
        registration: { select: { sponsor: { select: { memberId: true, name: true } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
    prisma.order.groupBy({ by: ["purpose"], where: WAITING_PAYMENT_WHERE, _count: { _all: true } }),
  ]);

  const counts = new Map(byType.map((g) => [g.purpose, g._count._all]));
  const total = byType.reduce((s, g) => s + g._count._all, 0);
  const now = Date.now();

  const tabs: { key?: string; label: string; count: number }[] = [
    { label: "All", count: total },
    ...Object.entries(REGISTRATION_TYPE_LABELS).map(([key, label]) => ({ key, label, count: counts.get(key) ?? 0 })),
  ];

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="flex items-center gap-2 text-2xl font-semibold text-navy-900">
        <Hourglass size={22} className="text-amber-500" /> Pending Payment
      </h1>
      <p className="mt-1 text-sm text-navy-600">
        Registrations of every type are only successful once payment is completed. These are still waiting — the account
        stays pending until the payment is verified. Unpaid registrations are deactivated automatically after{" "}
        {AUTO_DEACTIVATE_DAYS} days (Activate gives them a fresh {AUTO_DEACTIVATE_DAYS} days).
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map((t) => {
          const active = t.key === typeFilter;
          return (
            <Link
              key={t.label}
              href={t.key ? `/admin/waiting-payment?type=${t.key}` : "/admin/waiting-payment"}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                active ? "bg-navy-900 text-white" : "bg-white text-navy-700 ring-1 ring-navy-200 hover:bg-navy-50"
              }`}
            >
              {t.label}
              <span className={`rounded-full px-1.5 text-[10px] font-bold ${active ? "bg-white/20" : "bg-amber-100 text-amber-800"}`}>
                {t.count}
              </span>
            </Link>
          );
        })}
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-navy-100 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Order</th>
                <th className="px-4 py-2 font-medium">Type</th>
                <th className="px-4 py-2 font-medium">Member</th>
                <th className="px-4 py-2 font-medium">Mobile</th>
                <th className="px-4 py-2 font-medium">Registered by</th>
                <th className="px-4 py-2 font-medium">Amount</th>
                <th className="px-4 py-2 font-medium">Registered on</th>
                <th className="px-4 py-2 font-medium">Waiting</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Send payment link</th>
                <th className="px-4 py-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => {
                const days = calendarDaysAgo(o.createdAt, now);
                const deactivated = o.user.status === "INACTIVE" || o.user.status === "SUSPENDED";
                const daysLeft = Math.max(0, Math.ceil((autoDeactivateAt(o.updatedAt).getTime() - now) / DAY_MS));
                return (
                  <tr key={o.id} className="border-t border-navy-100">
                    <td className="px-4 py-2">
                      <Link href={`/orders/${o.id}`} className="font-mono text-xs text-navy-900 underline">
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-2 text-navy-700">{REGISTRATION_TYPE_LABELS[o.purpose] ?? o.purpose}</td>
                    <td className="px-4 py-2">
                      <Link href={`/admin/members/${o.user.id}`} className="text-navy-900 hover:underline">
                        <span className="font-mono text-xs">{o.user.memberId}</span>{" "}
                        <span className="text-navy-500">· {o.user.name}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-2 font-mono text-xs text-navy-700">{o.user.mobile}</td>
                    <td className="px-4 py-2 text-navy-700">
                      {o.registration?.sponsor ? (
                        <>
                          <span className="font-mono text-xs">{o.registration.sponsor.memberId}</span>{" "}
                          <span className="text-navy-500">· {o.registration.sponsor.name}</span>
                        </>
                      ) : (
                        <span className="text-navy-400">Self</span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-navy-700">₹{o.amount.toString()}</td>
                    <td className="px-4 py-2 text-navy-700">{o.createdAt.toLocaleDateString("en-IN")}</td>
                    <td className="px-4 py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          days >= 7 ? "bg-rose-100 text-rose-700" : days >= 2 ? "bg-amber-100 text-amber-800" : "bg-navy-100 text-navy-700"
                        }`}
                      >
                        {days === 0 ? "Today" : `${days} day${days === 1 ? "" : "s"}`}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      {deactivated ? (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">Deactivated</span>
                      ) : (
                        <>
                          <span className="rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-semibold text-green-700">Active</span>
                          <span className="mt-1 block whitespace-nowrap text-[10px] text-navy-400">
                            Auto-deactivates in {daysLeft} day{daysLeft === 1 ? "" : "s"}
                          </span>
                        </>
                      )}
                    </td>
                    <td className="px-4 py-2">
                      <PaymentLinkActions orderId={o.id} />
                    </td>
                    <td className="px-4 py-2">
                      <PendingRegistrationControls
                        orderId={o.id}
                        memberLabel={`${o.user.memberId} (${o.user.name})`}
                        deactivated={deactivated}
                      />
                    </td>
                  </tr>
                );
              })}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={11} className="px-4 py-8 text-center text-navy-500">
                    No registrations waiting for payment.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
