import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import {
  Users,
  UserPlus,
  KeyRound,
  ScrollText,
  History,
  AlertTriangle,
  Globe,
  Database,
  ShieldAlert,
  ArrowRight,
} from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatCard, STAT_COLORS, type StatColor } from "@/components/ui/stat-card";

export default async function SecurityAdministrationPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/security-administration");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const since = new Date();
  since.setDate(since.getDate() - 1);

  const [adminCount, subAdminCount, failedAttemptsToday, auditLogCount] = await Promise.all([
    prisma.user.count({ where: { role: "SUPER_ADMIN" } }),
    prisma.user.count({ where: { role: "SUPER_ADMIN", isSubAdmin: true } }),
    prisma.failedLoginAttempt.count({ where: { createdAt: { gte: since } } }),
    prisma.adminAuditLog.count(),
  ]);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Security &amp; Administration</h1>
      <p className="mt-1 text-sm text-navy-600">Admin accounts, login activity, and audit trails for this platform.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Admin accounts" value={adminCount} color="blue" href="/admin/security-administration/admin-users" />
        <StatCard icon={UserPlus} label="Sub admins" value={subAdminCount} color="purple" href="/admin/security-administration/admin-users" />
        <StatCard icon={AlertTriangle} label="Failed logins (24h)" value={failedAttemptsToday} color="rose" href="/admin/security-administration/failed-logins" />
        <StatCard icon={ScrollText} label="Audit log entries" value={auditLogCount} color="amber" href="/admin/audit-log" />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <HubCard href="/admin/security-administration/admin-users" icon={Users} color="blue" title="Admin Users" description="Every super admin and sub-admin account." />
        <HubCard href="/admin/security-administration/create-sub-admin" icon={UserPlus} color="green" title="Create Sub Admin" description="Add a new admin account." />
        <HubCard href="/admin/security-administration/roles-permissions" icon={KeyRound} color="indigo" title="Role & Permission Management" description="What each admin role can access today." />
        <HubCard href="/admin/audit-log" icon={ScrollText} color="amber" title="Admin Activity Logs" description="Every sensitive admin action, chronologically." />
        <HubCard href="/admin/security-administration/login-history" icon={History} color="teal" title="Login History" description="Every successful admin sign-in." />
        <HubCard href="/admin/security-administration/failed-logins" icon={AlertTriangle} color="rose" title="Failed Login Attempts" description="Rejected sign-in attempts, with the reason." />
        <HubCard href="/admin/security-administration/ip-restrictions" icon={Globe} color="pink" title="IP Restrictions" description="Which IPs admins sign in from — reporting only, nothing is blocked." />
        <HubCard href="/admin/security-administration/data-audit-logs" icon={ShieldAlert} color="purple" title="Data Audit Logs" description="The same audit trail, grouped by what it affected." />
        <HubCard href="/admin/security-administration/backup-history" icon={Database} color="blue" title="Database Backup History" description="Trigger a manual backup and see past runs." />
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
  icon: typeof Users;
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
