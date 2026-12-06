import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft, Network, CheckCircle2, Hourglass, UserPlus2 } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLegCompletionCounts } from "@/lib/tree/completion-stats";
import { StatCard } from "@/components/ui/stat-card";

export default async function GenealogyReportsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/genealogy/reports");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [levelCounts, legCompletion, totalReferrals, paidReferrals] = await Promise.all([
    prisma.treePlacement.groupBy({ by: ["level"], _count: { _all: true }, orderBy: { level: "asc" } }),
    getLegCompletionCounts(),
    prisma.referralRelationship.count(),
    prisma.referralRelationship.count({ where: { referee: { orders: { some: { status: "PAID" } } } } }),
  ]);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/genealogy" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Network / Genealogy Management
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Genealogy Reports</h1>
      <p className="mt-1 text-sm text-navy-600">Network structure at a glance — level distribution, leg completion, and referral conversion.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard icon={CheckCircle2} label="Completed members" value={legCompletion.completed} color="green" description="All 3 direct slots filled" />
        <StatCard icon={Hourglass} label="Under process members" value={legCompletion.underProcess} color="amber" description="1 or 2 direct slots filled" />
        <StatCard icon={UserPlus2} label="New members" value={legCompletion.newMember} color="blue" description="No direct slots filled yet" />
      </div>

      <section className="mt-8">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-navy-900">
          <Network size={18} />
          Tree level distribution
        </h2>
        <div className="mt-3 flex flex-wrap gap-3">
          {levelCounts.map((l) => (
            <Link
              key={l.level}
              href={`/admin/genealogy/levels?level=${l.level}`}
              className="rounded-lg border border-navy-100 bg-white px-4 py-3 text-center hover:border-navy-300"
            >
              <p className="text-xs text-navy-500">Level {l.level}</p>
              <p className="text-lg font-semibold text-navy-900">{l._count._all}</p>
            </Link>
          ))}
          {levelCounts.length === 0 && <p className="text-sm text-navy-500">No placements yet.</p>}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-navy-900">Referral conversion</h2>
        <div className="mt-3 max-w-sm rounded-lg border border-navy-100 bg-white p-4 text-sm">
          <p className="text-navy-700">{totalReferrals} total referral(s) made</p>
          <p className="mt-1 text-navy-700">{paidReferrals} resulted in a paid order</p>
          <p className="mt-1 text-navy-500">
            {totalReferrals > 0 ? `${((paidReferrals / totalReferrals) * 100).toFixed(1)}%` : "—"} conversion rate
          </p>
        </div>
      </section>
    </div>
  );
}
