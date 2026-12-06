import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function PendingReferralsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/referral-management/pending");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const referrals = await prisma.referralRelationship.findMany({
    where: { referee: { orders: { none: { status: "PAID" } } } },
    include: {
      referrer: { select: { memberId: true, name: true } },
      referee: { select: { memberId: true, name: true, status: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/referral-management" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Referral Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Pending Referrals</h1>
      <p className="mt-1 text-sm text-navy-600">Referrals where the referee hasn&apos;t completed a paid order yet.</p>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Referrer</th>
              <th className="px-4 py-2 font-medium">Referee</th>
              <th className="px-4 py-2 font-medium">Referee status</th>
              <th className="px-4 py-2 font-medium">Referred on</th>
            </tr>
          </thead>
          <tbody>
            {referrals.map((r) => (
              <tr key={r.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">
                  {r.referrer.name} <span className="font-mono text-xs text-navy-400">{r.referrer.memberId}</span>
                </td>
                <td className="px-4 py-2 text-navy-900">
                  {r.referee.name} <span className="font-mono text-xs text-navy-400">{r.referee.memberId}</span>
                </td>
                <td className="px-4 py-2 text-navy-700">{r.referee.status}</td>
                <td className="px-4 py-2 text-navy-700">{r.createdAt.toLocaleDateString("en-IN")}</td>
              </tr>
            ))}
            {referrals.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                  No pending referrals — every referral has converted.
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
