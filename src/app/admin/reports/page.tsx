import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import {
  UserPlus,
  ShoppingCart,
  IndianRupee,
  Network,
  Share2,
  Receipt,
  Coins,
  Award,
  Download,
  ArrowRight,
  MessageSquareWarning,
  Hourglass,
  CheckCircle2,
  AlarmClock,
  PackageX,
  Undo2,
  Timer,
  CalendarRange,
} from "lucide-react";
import { complaintWhere, OVERDUE_DAYS } from "@/lib/complaint-reports";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTotalJoiningStats, getTotalCollection } from "@/lib/admin-reports";
import { StatCard, STAT_COLORS, type StatColor } from "@/components/ui/stat-card";

export default async function ReportsAndAnalyticsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/reports");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const now = new Date();
  const [joiningStats, collection, totalNetwork, rewardsIssued, [totalComplaints, pendingComplaints, resolvedComplaints, overdueComplaints]] = await Promise.all([
    getTotalJoiningStats(),
    getTotalCollection(),
    prisma.treePlacement.count(),
    Promise.all([
      prisma.silverPointLedger.count({ where: { status: "APPROVED" } }),
      prisma.goldenPointLedger.count({ where: { status: "APPROVED" } }),
      prisma.bonusPointLedger.count({ where: { status: "APPROVED" } }),
    ]).then(([s, g, b]) => s + g + b),
    Promise.all([
      prisma.supportTicket.count({ where: complaintWhere("all", now) }),
      prisma.supportTicket.count({ where: complaintWhere("pending", now) }),
      prisma.supportTicket.count({ where: complaintWhere("resolved", now) }),
      prisma.supportTicket.count({ where: complaintWhere("overdue", now) }),
    ]),
  ]);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Reports &amp; Analytics</h1>
      <p className="mt-1 text-sm text-navy-600">Registrations, sales, revenue, network, referrals, points, and rewards in one place.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={UserPlus} label="Total registrations" value={joiningStats.totalRegistrations} color="blue" href="/admin/reports/registrations" />
        <StatCard icon={IndianRupee} label="Total revenue" value={`₹${collection.totalInr.toLocaleString("en-IN")}`} color="green" href="/admin/reports/revenue" />
        <StatCard icon={Network} label="Total network" value={totalNetwork} color="purple" href="/admin/genealogy" />
        <StatCard icon={Award} label="Rewards issued" value={rewardsIssued} color="amber" href="/admin/reports/rewards" />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <HubCard href="/admin/reports/registrations" icon={UserPlus} color="blue" title="Member Registration Report" description="Every registration, by method and status, with daily signup trend." />
        <HubCard href="/admin/reports/sales" icon={ShoppingCart} color="purple" title="Daily / Monthly Sales Report" description="Product sales grouped by day and by month." />
        <HubCard href="/admin/reports/revenue" icon={IndianRupee} color="green" title="Revenue Report" description="Total collected, broken down by registration vs. product revenue." />
        <HubCard href="/admin/genealogy/levels" icon={Network} color="indigo" title="Level-wise Network Report" description="Every member placed at a given level, 1 through 9." />
        <HubCard href="/admin/reports/referral-performance" icon={Share2} color="teal" title="Referral Performance Report" description="Referral conversion rate and the top-performing referrers." />
        <HubCard href="/admin/payment-management" icon={Receipt} color="rose" title="Payment Report" description="All transactions, verification status, and refunds." />
        <HubCard href="/admin/reports/silver-points" icon={Coins} color="amber" title="Silver Point Report" description="Silver Points issued, by status, and the top holders." />
        <HubCard href="/admin/reports/rewards" icon={Award} color="pink" title="Reward Report" description="Reward rules and how many Silver, Golden, and Bonus Points were issued." />
        <HubCard href="/admin/products/download-history" icon={Download} color="blue" title="Product Download Report" description="Every individual product file download, newest first." />
      </div>

      <h2 className="mt-10 text-lg font-semibold text-navy-900">Complaints &amp; Grievances</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={MessageSquareWarning} label="Total complaints" value={totalComplaints} color="blue" href="/admin/reports/complaints?filter=all" />
        <StatCard icon={Hourglass} label="Pending complaints" value={pendingComplaints} color="amber" href="/admin/reports/complaints?filter=pending" />
        <StatCard icon={CheckCircle2} label="Resolved complaints" value={resolvedComplaints} color="green" href="/admin/reports/complaints?filter=resolved" />
        <StatCard icon={AlarmClock} label="Overdue complaints" value={overdueComplaints} color="rose" href="/admin/reports/complaints?filter=overdue" />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <HubCard href="/admin/reports/complaints?filter=all" icon={MessageSquareWarning} color="blue" title="Total Complaints" description="Every complaint members have raised." />
        <HubCard href="/admin/reports/complaints?filter=pending" icon={Hourglass} color="amber" title="Pending Complaints" description="Complaints still open or in progress." />
        <HubCard href="/admin/reports/complaints?filter=resolved" icon={CheckCircle2} color="green" title="Resolved Complaints" description="Complaints resolved or closed, with time taken." />
        <HubCard href="/admin/reports/complaints?filter=overdue" icon={AlarmClock} color="rose" title="Overdue Complaints" description={`Complaints still open after ${OVERDUE_DAYS} days.`} />
        <HubCard href="/admin/reports/complaints/by-product" icon={PackageX} color="purple" title="Product-wise Complaints" description="Complaints per product, with complaint rate against sales." />
        <HubCard href="/admin/reports/refund-requests" icon={Undo2} color="pink" title="Refund Requests" description="Refund requests by status and month, with amounts." />
        <HubCard href="/admin/reports/complaints/resolution-time" icon={Timer} color="teal" title="Complaint Resolution Time" description="Average and median time to resolve, and the slowest cases." />
        <HubCard href="/admin/reports/grievance-monthly" icon={CalendarRange} color="indigo" title="Monthly Grievance Report" description="Complaints received and resolved per month — printable." />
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
  icon: typeof UserPlus;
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
