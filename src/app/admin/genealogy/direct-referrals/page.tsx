import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";

export default async function DirectReferralReportPage({
  searchParams,
}: {
  searchParams: Promise<{ referrer?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/genealogy/direct-referrals");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { referrer } = await searchParams;
  const referrerId = referrer?.trim().toUpperCase();

  const relationships = await prisma.referralRelationship.findMany({
    where: referrerId ? { referrer: { memberId: referrerId } } : undefined,
    include: {
      referrer: { select: { memberId: true, name: true } },
      referee: {
        select: {
          memberId: true,
          name: true,
          status: true,
          orders: { where: { status: "PAID" }, select: { id: true }, take: 1 },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/genealogy" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Network / Genealogy Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Direct Referral Report</h1>
      <p className="mt-1 text-sm text-navy-600">Every direct referral made, who made it, and whether it converted to a paid order.</p>

      <form className="mt-4 flex gap-2" action="/admin/genealogy/direct-referrals">
        <input
          name="referrer"
          defaultValue={referrer}
          placeholder="Filter by referrer's Member ID"
          className="w-64 rounded-lg border border-navy-200 px-3 py-2 text-sm shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <Button type="submit">Filter</Button>
        {referrer && (
          <Link href="/admin/genealogy/direct-referrals" className="text-sm font-medium text-navy-500 hover:text-navy-700">
            Clear
          </Link>
        )}
      </form>

      <div className="mt-6 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Referrer</th>
              <th className="px-4 py-2 font-medium">Referee</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Converted</th>
              <th className="px-4 py-2 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {relationships.map((r) => (
              <tr key={r.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">
                  {r.referrer.name} <span className="font-mono text-xs text-navy-400">{r.referrer.memberId}</span>
                </td>
                <td className="px-4 py-2 text-navy-900">
                  {r.referee.name} <span className="font-mono text-xs text-navy-400">{r.referee.memberId}</span>
                </td>
                <td className="px-4 py-2 text-navy-700">{r.referee.status}</td>
                <td className="px-4 py-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      r.referee.orders.length > 0 ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"
                    }`}
                  >
                    {r.referee.orders.length > 0 ? "Yes" : "No"}
                  </span>
                </td>
                <td className="px-4 py-2 text-navy-700">{r.createdAt.toLocaleDateString("en-IN")}</td>
              </tr>
            ))}
            {relationships.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                  No referrals found.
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
