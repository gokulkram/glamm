import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAchieversList } from "@/lib/admin-reports";

export default async function ReferralPerformanceReportPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/reports/referral-performance");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [totalReferrals, paidReferrals, achievers, topReferrers] = await Promise.all([
    prisma.referralRelationship.count(),
    prisma.referralRelationship.count({ where: { referee: { orders: { some: { status: "PAID" } } } } }),
    getAchieversList(20),
    prisma.referralRelationship.groupBy({ by: ["referrerId"], _count: { referrerId: true }, orderBy: { _count: { referrerId: "desc" } }, take: 10 }),
  ]);

  const referrerUsers = await prisma.user.findMany({
    where: { id: { in: topReferrers.map((r) => r.referrerId) } },
    select: { id: true, memberId: true, name: true },
  });
  const referrerById = new Map(referrerUsers.map((u) => [u.id, u]));

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/reports" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Reports &amp; Analytics
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Referral Performance Report</h1>
      <p className="mt-1 text-sm text-navy-600">Referral conversion rate and the top-performing referrers.</p>

      <div className="mt-6 max-w-sm rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
        <p className="text-navy-700">{totalReferrals} total referral(s) made</p>
        <p className="mt-1 text-navy-700">{paidReferrals} resulted in a paid order</p>
        <p className="mt-1 text-navy-500">
          {totalReferrals > 0 ? `${((paidReferrals / totalReferrals) * 100).toFixed(1)}%` : "—"} conversion rate
        </p>
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">Top referrers</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Member</th>
                <th className="px-4 py-2 font-medium">Direct referrals made</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {topReferrers.map((r) => {
                const user = referrerById.get(r.referrerId);
                return (
                  <tr key={r.referrerId} className="border-t border-navy-100">
                    <td className="px-4 py-2 text-navy-900">
                      {user?.name ?? "—"} <span className="font-mono text-xs text-navy-400">{user?.memberId}</span>
                    </td>
                    <td className="px-4 py-2 text-navy-700">{r._count.referrerId}</td>
                    <td className="px-4 py-2 text-right">
                      {user && (
                        <Link href={`/admin/genealogy/direct-referrals?referrer=${user.memberId}`} className="text-xs font-medium text-indigo-600 hover:text-indigo-800">
                          View their referrals
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
              {topReferrers.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-navy-500">
                    No referrals made yet.
                  </td>
                </tr>
              )}
            </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">Achievers</h2>
        {achievers.length === 0 ? (
          <p className="mt-3 text-sm text-navy-500">No one has unlocked an achievement beyond joining yet.</p>
        ) : (
          <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
              <thead className="bg-navy-50 text-left text-navy-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Member</th>
                  <th className="px-4 py-2 font-medium">Level</th>
                  <th className="px-4 py-2 font-medium">Direct referrals</th>
                  <th className="px-4 py-2 font-medium">Points</th>
                  <th className="px-4 py-2 font-medium">Achievements</th>
                </tr>
              </thead>
              <tbody>
                {achievers.map((a) => (
                  <tr key={a.userId} className="border-t border-navy-100">
                    <td className="px-4 py-2 text-navy-900">
                      {a.name} <span className="font-mono text-xs text-navy-500">{a.memberId}</span>
                    </td>
                    <td className="px-4 py-2 text-navy-700">{a.level}</td>
                    <td className="px-4 py-2 text-navy-700">{a.directReferralCount}</td>
                    <td className="px-4 py-2 text-navy-700">{a.totalPoints}</td>
                    <td className="px-4 py-2">
                      <div className="flex flex-wrap gap-1">
                        {a.unlockedLabels.map((label) => (
                          <span key={label} className="rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-medium text-gold-700">
                            {label}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
