import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import {
  Network,
  GitBranch,
  Share2,
  Share2 as SponsorIcon,
  Layers,
  Users,
  ArrowUpDown,
  History,
  Search,
  BarChart3,
  ArrowRight,
} from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatCard, STAT_COLORS, type StatColor } from "@/components/ui/stat-card";

export default async function GenealogyManagementPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/genealogy");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [totalNetwork, totalRoots, totalDirectReferrals, deepestLevel] = await Promise.all([
    prisma.treePlacement.count(),
    prisma.treePlacement.count({ where: { parentId: null } }),
    prisma.referralRelationship.count(),
    prisma.treePlacement.aggregate({ _max: { level: true } }),
  ]);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Network / Genealogy Management</h1>
      <p className="mt-1 text-sm text-navy-600">
        Explore the referral network&apos;s structure, sponsor attribution, levels, and placement records.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Network} label="Total network members" value={totalNetwork} color="blue" />
        <StatCard icon={GitBranch} label="Network roots" value={totalRoots} color="purple" description="Direct Entry trees" />
        <StatCard icon={Share2} label="Total referrals made" value={totalDirectReferrals} color="teal" />
        <StatCard icon={Layers} label="Deepest level reached" value={deepestLevel._max.level ?? 0} color="amber" />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <HubCard
          href="/admin/genealogy/complete-tree"
          icon={Network}
          color="blue"
          title="Complete Network Tree"
          description="Every root in the network, with a drill-down into each one's full downline."
        />
        <HubCard
          href="/admin/genealogy/sponsor-tree"
          icon={SponsorIcon}
          color="pink"
          title="Sponsor Tree"
          description="Who introduced whom — attribution, separate from structural placement."
        />
        <HubCard
          href="/admin/tree"
          icon={GitBranch}
          color="indigo"
          title="Referral Tree"
          description="Look up any member's downline and expand it node by node."
        />
        <HubCard
          href="/admin/genealogy/levels"
          icon={Layers}
          color="purple"
          title="Level-wise Members"
          description="Browse every member placed at a given level, 1 through 9."
        />
        <HubCard
          href="/admin/genealogy/direct-referrals"
          icon={Users}
          color="green"
          title="Direct Referral Report"
          description="Every direct referral made, who made it, and whether it converted."
        />
        <HubCard
          href="/admin/genealogy/upline-downline"
          icon={ArrowUpDown}
          color="teal"
          title="Upline / Downline Details"
          description="A member's full sponsor chain upward and direct downline below."
        />
        <HubCard
          href="/admin/genealogy/placement-history"
          icon={History}
          color="amber"
          title="Member Placement History"
          description="A chronological record of every tree placement event."
        />
        <HubCard
          href="/admin/genealogy/search"
          icon={Search}
          color="rose"
          title="Network Search"
          description="Find any member by Member ID, name, or mobile number."
        />
        <HubCard
          href="/admin/genealogy/reports"
          icon={BarChart3}
          color="blue"
          title="Genealogy Reports"
          description="Level distribution, leg completion, and referral conversion in one place."
        />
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
  icon: typeof Network;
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
