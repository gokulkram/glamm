import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import {
  IdCard,
  Link2,
  CheckCircle2,
  Hourglass,
  ShieldCheck,
  BarChart3,
  Copy,
  ArrowRight,
} from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatCard, STAT_COLORS, type StatColor } from "@/components/ui/stat-card";

export default async function ReferralManagementPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/referral-management");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [totalReferrals, successfulCount, totalVisits, duplicateAttempts] = await Promise.all([
    prisma.referralRelationship.count(),
    prisma.referralRelationship.count({ where: { referee: { orders: { some: { status: "PAID" } } } } }),
    prisma.referralLinkVisit.count(),
    prisma.duplicateReferralAttempt.count(),
  ]);
  const pendingCount = totalReferrals - successfulCount;

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Referral Management</h1>
      <p className="mt-1 text-sm text-navy-600">Referral IDs, link activity, conversion, validation rules, and abuse signals.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={CheckCircle2} label="Successful referrals" value={successfulCount} color="green" />
        <StatCard icon={Hourglass} label="Pending referrals" value={pendingCount} color="amber" />
        <StatCard icon={Link2} label="Referral link visits" value={totalVisits} color="blue" />
        <StatCard icon={ShieldCheck} label="Duplicate signup attempts" value={duplicateAttempts} color="rose" />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <HubCard href="/admin/referral-management/id-management" icon={IdCard} color="blue" title="Referral ID Management" description="Look up any member's Referral ID and shareable referral link." />
        <HubCard href="/admin/referral-management/link-tracking" icon={Link2} color="indigo" title="Referral Link Tracking" description="Visits per referral code, and how many converted." />
        <HubCard href="/admin/referral-management/successful" icon={CheckCircle2} color="green" title="Successful Referrals" description="Referrals where the referee made a paid order." />
        <HubCard href="/admin/referral-management/pending" icon={Hourglass} color="amber" title="Pending Referrals" description="Referrals where the referee hasn't paid yet." />
        <HubCard href="/admin/referral-management/validation" icon={ShieldCheck} color="purple" title="Referral Validation" description="The rules every referral signup is checked against." />
        <HubCard href="/admin/reports/referral-performance" icon={BarChart3} color="teal" title="Referral Conversion Report" description="Conversion rate, top referrers, and achievers." />
        <HubCard href="/admin/referral-management/duplicate-detection" icon={Copy} color="rose" title="Duplicate Referral Detection" description="Signup attempts rejected for an already-used email or mobile." />
      </div>
    </div>
  );
}

function HubCard({
  href,
  icon: Icon,
  color,
  title,
  description,
}: {
  href: string;
  icon: typeof IdCard;
  color: StatColor;
  title: string;
  description: string;
}) {
  const c = STAT_COLORS[color];
  return (
    <Link
      href={href}
      className="card-hover group flex items-start gap-3 rounded-xl border border-navy-100 bg-white p-5 shadow-sm hover:border-navy-200"
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${c.icon}`}>
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="flex items-center gap-1 text-sm font-semibold text-navy-900">
          {title}
          <ArrowRight size={14} className="text-navy-400 transition-transform group-hover:translate-x-0.5" />
        </h3>
        <p className="mt-1 text-xs text-navy-500">{description}</p>
      </div>
    </Link>
  );
}
