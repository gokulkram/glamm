import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import {
  Landmark,
  Hourglass,
  CheckCircle2,
  XCircle,
  Wallet2,
  ShieldCheck,
  History,
  BarChart3,
  ArrowRight,
} from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatCard, STAT_COLORS, type StatColor } from "@/components/ui/stat-card";
import { getSettingStrings } from "@/lib/settings";
import { WITHDRAWAL_SETTING_KEYS } from "@/lib/withdrawals";
import { SettingField } from "@/components/admin/setting-field";
import { SettingsCard } from "@/components/admin/compliance-page";

export default async function WithdrawalManagementPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/withdrawal-management");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [totalRequests, pendingCount, approvedCount, rejectedCount, s] = await Promise.all([
    prisma.withdrawalRequest.count(),
    prisma.withdrawalRequest.count({ where: { status: { in: ["PENDING", "UNDER_REVIEW"] } } }),
    prisma.withdrawalRequest.count({ where: { status: { in: ["APPROVED", "PROCESSING"] } } }),
    prisma.withdrawalRequest.count({ where: { status: "REJECTED" } }),
    getSettingStrings(WITHDRAWAL_SETTING_KEYS),
  ]);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Withdrawal Management</h1>
      <p className="mt-1 text-sm text-navy-600">
        Workflow only — requests are reviewed and paid manually by an admin outside the app; there is
        no payout-gateway integration or automatic money transfer.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Landmark} label="Total requests" value={totalRequests} color="blue" href="/admin/withdrawal-management/requests" />
        <StatCard icon={Hourglass} label="Pending requests" value={pendingCount} color="amber" href="/admin/withdrawal-management/requests?status=PENDING" />
        <StatCard icon={CheckCircle2} label="Approved requests" value={approvedCount} color="green" href="/admin/withdrawal-management/requests?status=APPROVED" />
        <StatCard icon={XCircle} label="Rejected requests" value={rejectedCount} color="rose" href="/admin/withdrawal-management/requests?status=REJECTED" />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <HubCard href="/admin/withdrawal-management/requests" icon={Landmark} color="blue" title="Withdrawal Requests" description="Every request, with approve/reject actions." />
        <HubCard href="/admin/withdrawal-management/requests?status=PENDING" icon={Hourglass} color="amber" title="Pending Requests" description="Awaiting an admin decision." />
        <HubCard href="/admin/withdrawal-management/requests?status=APPROVED" icon={CheckCircle2} color="green" title="Approved Requests" description="Approved, awaiting manual payment." />
        <HubCard href="/admin/withdrawal-management/requests?status=REJECTED" icon={XCircle} color="rose" title="Rejected Requests" description="Declined, with the admin's reason." />
        <HubCard href="/admin/withdrawal-management/payment-processing" icon={Wallet2} color="purple" title="Payment Processing" description="Mark an approved request as paid with a reference." />
        <HubCard href="/admin/withdrawal-management/bank-verification" icon={ShieldCheck} color="teal" title="Bank Account Verification" description="Manually verify each member's bank account on file." />
        <HubCard href="/admin/withdrawal-management/history" icon={History} color="indigo" title="Withdrawal History" description="Every paid or rejected request, newest first." />
        <HubCard href="/admin/withdrawal-management/reports" icon={BarChart3} color="pink" title="Payout Reports" description="Total paid, pending, and rejected amounts." />
      </div>

      <div className="mt-8 max-w-2xl">
        <SettingsCard title="Withdrawal charges & TDS">
          <SettingField settingKey="withdrawal_charge_percent" label="Withdrawal charge (% of amount)" defaultValue={s.withdrawal_charge_percent ?? ""} placeholder="e.g. 2 — leave blank for none" />
          <SettingField settingKey="withdrawal_charge_flat_inr" label="Withdrawal charge (flat ₹ per request)" defaultValue={s.withdrawal_charge_flat_inr ?? ""} placeholder="e.g. 10 — leave blank for none" />
          <SettingField settingKey="tds_rate_percent" label="TDS (% of amount, if applicable)" defaultValue={s.tds_rate_percent ?? ""} placeholder="e.g. 5 — leave blank for no TDS" />
          <p className="text-xs text-navy-500">
            Members see these on the withdrawal form: Net payable = amount − charges − TDS. The TDS rate is the same one
            used in the members&apos; Tax / TDS wallet report.
          </p>
        </SettingsCard>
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
  icon: typeof Landmark;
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
