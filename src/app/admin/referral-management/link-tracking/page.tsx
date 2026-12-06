import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function ReferralLinkTrackingPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/referral-management/link-tracking");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const visitsByCode = await prisma.referralLinkVisit.groupBy({
    by: ["refCode"],
    _count: { refCode: true },
    orderBy: { _count: { refCode: "desc" } },
    take: 50,
  });

  const codes = visitsByCode.map((v) => v.refCode);
  const [referrers, referralCounts] = await Promise.all([
    prisma.user.findMany({ where: { memberId: { in: codes } }, select: { id: true, memberId: true, name: true } }),
    prisma.referralRelationship.groupBy({
      by: ["referrerId"],
      _count: { referrerId: true },
      where: { referrer: { memberId: { in: codes } } },
    }),
  ]);
  const referrerByCode = new Map(referrers.map((r) => [r.memberId, r]));
  const referralCountByUserId = new Map(referralCounts.map((r) => [r.referrerId, r._count.referrerId]));

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/referral-management" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Referral Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Referral Link Tracking</h1>
      <p className="mt-1 text-sm text-navy-600">
        Every visit to a referral landing page is counted here, whether or not it leads to a completed
        registration — so a code with many visits but few conversions stands out.
      </p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Referral code</th>
              <th className="px-4 py-2 font-medium">Owner</th>
              <th className="px-4 py-2 font-medium">Link visits</th>
              <th className="px-4 py-2 font-medium">Referrals completed</th>
            </tr>
          </thead>
          <tbody>
            {visitsByCode.map((v) => {
              const owner = referrerByCode.get(v.refCode);
              const completed = owner ? referralCountByUserId.get(owner.id) ?? 0 : 0;
              return (
                <tr key={v.refCode} className="border-t border-navy-100">
                  <td className="px-4 py-2 font-mono text-navy-900">{v.refCode}</td>
                  <td className="px-4 py-2 text-navy-700">{owner ? owner.name : "— (not a real member)"}</td>
                  <td className="px-4 py-2 text-navy-700">{v._count.refCode}</td>
                  <td className="px-4 py-2 text-navy-700">{completed}</td>
                </tr>
              );
            })}
            {visitsByCode.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                  No referral link visits recorded yet.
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
