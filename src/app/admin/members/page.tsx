import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Users, UserPlus, UserCheck, UserX, ShieldAlert, ArrowRight } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { STAT_COLORS, type StatColor } from "@/components/ui/stat-card";

export default async function MemberManagementHubPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/members");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [totalCount, newCount, activeCount, inactiveCount, blockedCount] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { status: "PENDING" } }),
    prisma.user.count({ where: { status: "ACTIVE" } }),
    prisma.user.count({ where: { status: "INACTIVE" } }),
    prisma.user.count({ where: { status: "SUSPENDED" } }),
  ]);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Member Management</h1>
      <p className="mt-1 text-sm text-navy-600">
        Browse, filter, and manage every member and customer account on the platform.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <HubCard
          href="/admin/members/all"
          icon={Users}
          color="blue"
          title="All Members"
          description="Search and filter every account."
          count={totalCount}
        />
        <HubCard
          href="/admin/members/all?status=PENDING"
          icon={UserPlus}
          color="amber"
          title="New Registrations"
          description="Not yet activated."
          count={newCount}
        />
        <HubCard
          href="/admin/members/all?status=ACTIVE"
          icon={UserCheck}
          color="green"
          title="Active Members"
          description="Currently active accounts."
          count={activeCount}
        />
        <HubCard
          href="/admin/members/all?status=INACTIVE"
          icon={UserX}
          color="teal"
          title="Inactive Members"
          description="Marked inactive."
          count={inactiveCount}
        />
        <HubCard
          href="/admin/members/all?status=SUSPENDED"
          icon={ShieldAlert}
          color="rose"
          title="Blocked Members"
          description="Suspended accounts."
          count={blockedCount}
        />
      </div>

      <p className="mt-10 text-sm text-navy-600">
        To manage a specific member&apos;s profile, login history, documents, details, or account
        statement, open them from <Link href="/admin/members/all" className="underline">All Members</Link>.
      </p>
    </div>
  );
}

function HubCard({
  href,
  icon: Icon,
  color,
  title,
  description,
  count,
}: {
  href: string;
  icon: typeof Users;
  color: StatColor;
  title: string;
  description: string;
  count: number;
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
        <p className="mt-2 text-xl font-bold text-navy-900">{count}</p>
      </div>
    </Link>
  );
}
