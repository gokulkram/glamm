import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { SlidersHorizontal, KeyRound, Database, Wrench, LockKeyhole, ArrowRight } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { STAT_COLORS, type StatColor } from "@/components/ui/stat-card";

export default async function AdminSettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/settings");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Settings</h1>
      <p className="mt-1 text-sm text-navy-600">Business settings, admin access, backups, and your own account.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <HubCard href="/admin/settings/general" icon={SlidersHorizontal} color="blue" title="General Settings" description="Registration / product order amount." />
        <HubCard href="/admin/security-administration/roles-permissions" icon={KeyRound} color="indigo" title="Permission" description="What each admin role can access." />
        <HubCard href="/admin/security-administration/backup-history" icon={Database} color="teal" title="Backup / Restore" description="Take a database backup or restore from a past one." />
        <HubCard href="/admin/settings/configuration" icon={Wrench} color="amber" title="Configuration" description="Status of email, payment, storage, and app settings." />
        <HubCard href="/admin/settings/change-password" icon={LockKeyhole} color="rose" title="Change Password" description="Change the password for your admin account." />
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
  icon: typeof KeyRound;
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
