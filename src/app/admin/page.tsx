import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import {
  Users,
  UserCheck,
  UserX,
  Package,
  LifeBuoy,
  AlertTriangle,
  Tags,
  Receipt,
  GitBranch,
  Coins,
  ShieldCheck,
  BarChart3,
  ScrollText,
  Settings,
  ArrowRight,
  Wallet,
  Megaphone,
  Gem,
  CalendarCheck,
  ShoppingCart,
  Landmark,
  Share2,
  GitFork,
  Network,
  Award,
  ClipboardCheck,
  CreditCard,
  Link2,
  ShieldAlert,
  Trophy,
  BadgeCheck,
  UserPlus2,
  TrendingUp,
  PackagePlus,
  FolderPlus,
  ImageUp,
} from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { STAT_COLORS, type StatColor } from "@/components/ui/stat-card";
import { MemberStatCard } from "@/components/dashboard/member-stat-card";
import { AdminQuickAction } from "@/components/admin/admin-quick-action";
import { NetworkStrengthDonut } from "@/components/admin/network-strength-donut";
import { countPendingPhotoApprovals } from "@/lib/photo-approval";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";

export default async function AdminDashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session) redirect("/login");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const now = new Date();
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const [
    totalUsers,
    activeUsers,
    inactiveUsers,
    enabledRewardRules,
    todaysRegistrations,
    totalProductSales,
    revenueResult,
    pendingOrdersCount,
    totalReferrals,
    directReferralsLevel1,
    totalNetwork,
    level2Count,
    level3PlusCount,
    silverPointsResult,
    silverEntryCount,
    goldenEntryCount,
    bonusEntryCount,
    pendingRegistrations,
    thisMonthNewUsers,
    lastMonthNewUsers,
    adminProfile,
    recentRegistrations,
    pendingPhotoApprovals,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { status: "ACTIVE" } }),
    prisma.user.count({ where: { status: "INACTIVE" } }),
    prisma.rewardRule.count({ where: { isEnabled: true } }),
    prisma.registration.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.order.count({ where: { purpose: "PRODUCT_PURCHASE", status: "PAID" } }),
    prisma.order.aggregate({ where: { status: "PAID" }, _sum: { amount: true } }),
    prisma.order.count({ where: { status: { in: ["CREATED", "PENDING"] } } }),
    prisma.referralRelationship.count(),
    prisma.treePlacement.count({ where: { level: 1 } }),
    prisma.treePlacement.count(),
    prisma.treePlacement.count({ where: { level: 2 } }),
    prisma.treePlacement.count({ where: { level: { gte: 3 } } }),
    prisma.silverPointLedger.aggregate({ where: { status: "APPROVED" }, _sum: { points: true } }),
    prisma.silverPointLedger.count({ where: { status: "APPROVED" } }),
    prisma.goldenPointLedger.count({ where: { status: "APPROVED" } }),
    prisma.bonusPointLedger.count({ where: { status: "APPROVED" } }),
    prisma.registration.count({ where: { status: "PENDING" } }),
    prisma.user.count({ where: { createdAt: { gte: startOfThisMonth } } }),
    prisma.user.count({ where: { createdAt: { gte: startOfLastMonth, lt: startOfThisMonth } } }),
    prisma.user.findUnique({ where: { id: session.user.id }, select: { photoUrl: true } }),
    prisma.user.findMany({
      where: { role: { in: ["MEMBER", "CUSTOMER"] } },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { memberId: true, name: true, createdAt: true },
    }),
    countPendingPhotoApprovals(),
  ]);

  const totalRevenue = Number(revenueResult._sum.amount ?? 0);
  const totalSilverPoints = silverPointsResult._sum.points ?? 0;
  const rewardsIssued = silverEntryCount + goldenEntryCount + bonusEntryCount;
  const pendingApprovals = pendingRegistrations + pendingOrdersCount;
  const level1AndRootCount = Math.max(0, totalNetwork - level2Count - level3PlusCount);
  const monthGrowthPercent =
    lastMonthNewUsers > 0
      ? Math.round(((thisMonthNewUsers - lastMonthNewUsers) / lastMonthNewUsers) * 100)
      : thisMonthNewUsers > 0
        ? 100
        : 0;

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <div className="relative flex flex-wrap items-center gap-4 overflow-hidden rounded-2xl bg-gradient-to-r from-navy-900 via-indigo-800 to-purple-800 px-6 py-8 text-white shadow-sm sm:px-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={adminProfile?.photoUrl ?? DEFAULT_AVATAR}
          alt=""
          className="h-14 w-14 shrink-0 rounded-full border-2 border-white/30 object-cover"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-white/70">Welcome back,</p>
          <h1 className="flex items-center gap-1.5 text-2xl font-semibold">
            {session.user.name ?? "Super Admin"}
            <BadgeCheck size={18} className="text-blue-300" />
          </h1>
          <p className="mt-1 text-sm text-white/80">Signed in as {session.user.email}.</p>
          {enabledRewardRules > 0 && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-xs text-white/90">
              <AlertTriangle size={14} className="shrink-0 text-amber-300" />
              <span>
                {enabledRewardRules} reward rule(s) are ENABLED.{" "}
                <Link href="/admin/reward-rules" className="font-medium underline">
                  Review
                </Link>{" "}
                and confirm documented legal approval.
              </span>
            </p>
          )}
        </div>
        <Trophy size={64} className="hidden shrink-0 text-amber-300/80 sm:block" />
      </div>

      {pendingPhotoApprovals > 0 && (
        <Link
          href="/admin/approvals"
          className="mt-6 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm shadow-sm transition-colors hover:bg-amber-100"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <ImageUp size={18} />
          </span>
          <span className="flex-1 text-navy-800">
            <span className="font-semibold">
              {pendingPhotoApprovals} photo{pendingPhotoApprovals === 1 ? "" : "s"} waiting for approval.
            </span>{" "}
            New registrations and changed photos stay hidden until you approve them.
          </span>
          <span className="shrink-0 font-semibold text-amber-700">Review →</span>
        </Link>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <MemberStatCard icon={Users} label="Total Accounts" value={String(totalUsers)} caption="All time" color="blue" href="/admin/members" />
        <MemberStatCard icon={UserCheck} label="Active Accounts" value={String(activeUsers)} caption="Currently active" color="green" href="/admin/members?status=ACTIVE" />
        <MemberStatCard icon={UserX} label="Inactive Accounts" value={String(inactiveUsers)} caption="Marked inactive" color="amber" href="/admin/members?status=INACTIVE" />
        <MemberStatCard icon={CalendarCheck} label="Today's Registrations" value={String(todaysRegistrations)} caption="New signups today" color="purple" />
        <MemberStatCard icon={ShoppingCart} label="Total Product Sales" value={String(totalProductSales)} caption="Completed sales" color="pink" href="/admin/products" />
        <MemberStatCard icon={Landmark} label="Total Revenue" value={`₹${totalRevenue.toLocaleString("en-IN")}`} caption="Total collected amount" color="teal" href="/admin/orders" />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <MemberStatCard icon={Share2} label="Total Referrals" value={String(totalReferrals)} caption="Successful referrals" color="pink" href="/admin/tree" />
        <MemberStatCard icon={GitFork} label="Direct Referrals" value={String(directReferralsLevel1)} caption="Level 1 members" color="blue" />
        <MemberStatCard icon={Network} label="Total Network" value={String(totalNetwork)} caption="Members across all levels" color="purple" />
        <MemberStatCard
          icon={Coins}
          label="Silver Points"
          value={totalSilverPoints.toLocaleString("en-IN")}
          caption="Total silver points generated"
          color="amber"
          href="/admin/points/summary"
        />
        <MemberStatCard icon={Award} label="Rewards Issued" value={String(rewardsIssued)} caption="Total rewards distributed" color="pink" href="/admin/points" />
        <MemberStatCard icon={ClipboardCheck} label="Pending Approvals" value={String(pendingApprovals)} caption="Awaiting approval" color="teal" />
      </div>

      <div className="mt-10">
        <h2 className="text-lg font-semibold text-navy-900">Quick Actions</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <AdminQuickAction href="/admin/members/all" icon={UserPlus2} color="blue" title="Add Member" description="Register new member" />
          <AdminQuickAction href="/admin/products/new" icon={PackagePlus} color="green" title="Add Product" description="Create new product" />
          <AdminQuickAction href="/admin/categories" icon={FolderPlus} color="amber" title="Add Category" description="Create new category" />
          <AdminQuickAction href="/admin/reports" icon={BarChart3} color="purple" title="View Reports" description="Analytics & reports" />
          <AdminQuickAction href="/admin/news-events" icon={Megaphone} color="rose" title="Post News" description="Share with members" />
          <AdminQuickAction href="/admin/settings" icon={Settings} color="teal" title="System Settings" description="Manage system" />
        </div>
      </div>

      <div className="mt-10 grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-navy-900">Member Overview</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-navy-500">Total Members</dt>
              <dd className="font-semibold text-navy-900">{totalUsers}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-navy-500">Active Members</dt>
              <dd className="font-semibold text-navy-900">{activeUsers}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-navy-500">Inactive Members</dt>
              <dd className="font-semibold text-navy-900">{inactiveUsers}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-navy-500">Today&apos;s New Members</dt>
              <dd className="font-semibold text-navy-900">{todaysRegistrations}</dd>
            </div>
            <div className="flex items-center justify-between border-t border-navy-100 pt-2">
              <dt className="text-navy-500">This Month Growth</dt>
              <dd className={`flex items-center gap-1 font-semibold ${monthGrowthPercent >= 0 ? "text-green-600" : "text-rose-600"}`}>
                <TrendingUp size={13} />
                {monthGrowthPercent >= 0 ? "+" : ""}
                {monthGrowthPercent}%
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-navy-900">Recent Registrations</h2>
          <div className="mt-3 overflow-hidden rounded-lg border border-navy-100">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
              <thead className="bg-navy-50 text-left text-navy-500">
                <tr>
                  <th className="px-3 py-2 font-medium">Member ID</th>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Date &amp; Time</th>
                </tr>
              </thead>
              <tbody>
                {recentRegistrations.map((r) => (
                  <tr key={r.memberId} className="border-t border-navy-100">
                    <td className="px-3 py-2 font-mono text-navy-900">{r.memberId}</td>
                    <td className="px-3 py-2 text-navy-700">{r.name}</td>
                    <td className="px-3 py-2 text-navy-500">{r.createdAt.toLocaleString("en-IN")}</td>
                  </tr>
                ))}
                {recentRegistrations.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-3 py-4 text-center text-navy-500">
                      No registrations yet.
                    </td>
                  </tr>
                )}
              </tbody>
              </table>
            </div>
          </div>
          <Link href="/admin/members/all" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800">
            View All Registrations
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-navy-900">Network Strength</h2>
          <div className="mt-4">
            <NetworkStrengthDonut
              total={totalNetwork}
              slices={[
                { label: "Level 1", count: level1AndRootCount, color: "#22c55e", dotClass: "bg-green-500" },
                { label: "Level 2", count: level2Count, color: "#3b82f6", dotClass: "bg-blue-500" },
                { label: "Level 3+", count: level3PlusCount, color: "#6366f1", dotClass: "bg-indigo-500" },
              ]}
            />
          </div>
          <Link href="/admin/genealogy" className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800">
            View Network Tree
            <ArrowRight size={12} />
          </Link>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl bg-gradient-to-r from-amber-500 to-purple-700 px-6 py-6 text-white shadow-sm sm:px-8">
        <div className="flex items-center gap-3">
          <Trophy size={32} className="shrink-0" />
          <div>
            <h2 className="text-lg font-semibold">Unlock Higher Rewards!</h2>
            <p className="mt-0.5 text-sm text-white/80">Keep growing your network and earn more income &amp; rewards.</p>
          </div>
        </div>
        <Link
          href="/admin/reward-rules"
          className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-white px-4 py-2 text-sm font-medium text-navy-900 shadow-sm transition-transform hover:-translate-y-0.5"
        >
          View Reward Plan
          <ArrowRight size={14} />
        </Link>
      </div>

      <div className="mt-10">
        <h2 className="text-lg font-semibold text-navy-900">Manage</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <QuickLinkCard
            href="/admin/members"
            icon={Users}
            color="blue"
            title="Members"
            description="View, search, and change the status of member and customer accounts."
          />
          <QuickLinkCard
            href="/admin/products"
            icon={Package}
            color="purple"
            title="Products"
            description="Create, edit, publish, and upload files for the digital product catalogue."
          />
          <QuickLinkCard
            href="/admin/categories"
            icon={Tags}
            color="teal"
            title="Categories"
            description="Organize the product catalogue into browsable categories."
          />
          <QuickLinkCard
            href="/admin/orders"
            icon={Receipt}
            color="amber"
            title="Orders & Payments"
            description="Track registration and product orders, invoices, and payment status."
          />
          <QuickLinkCard
            href="/admin/payment-management"
            icon={CreditCard}
            color="rose"
            title="Payment Management"
            description="Transactions, verification, refunds, gateway status, and collection reports."
          />
          <QuickLinkCard
            href="/admin/withdrawal-management"
            icon={Landmark}
            color="purple"
            title="Withdrawal Management"
            description="Workflow-only withdrawal requests, approvals, and manual payouts."
          />
          <QuickLinkCard
            href="/admin/genealogy"
            icon={Network}
            color="indigo"
            title="Genealogy"
            description="Network tree, sponsor tree, levels, upline/downline, search, and reports."
          />
          <QuickLinkCard
            href="/admin/tree"
            icon={GitBranch}
            color="pink"
            title="Referral Tree"
            description="Search and inspect any member's position in the 9-level tree."
          />
          <QuickLinkCard
            href="/admin/referral-management"
            icon={Link2}
            color="teal"
            title="Referral Management"
            description="Referral IDs, link tracking, conversion, validation, and duplicate detection."
          />
          <QuickLinkCard
            href="/admin/points"
            icon={Coins}
            color="amber"
            title="Points Ledgers"
            description="Review every Silver, Bonus, and Golden Point entry across all members."
          />
          <QuickLinkCard
            href="/admin/points/summary"
            icon={Gem}
            color="purple"
            title="Point details (member-wise)"
            description="Each member's total Silver, Golden, and Bonus Points in one summary table."
          />
          <QuickLinkCard
            href="/admin/payments"
            icon={Wallet}
            color="green"
            title="Member Payments"
            description="Record real payments made to members and view each member's payment history."
          />
          <QuickLinkCard
            href="/admin/news-events"
            icon={Megaphone}
            color="blue"
            title="News & Events"
            description="Post seminars, updates, and new events with venue, date, time, and images."
          />
          <QuickLinkCard
            href="/admin/reward-rules"
            icon={ShieldCheck}
            color="rose"
            title="Reward Rules"
            description="Enable or disable point-granting rules, each requiring a legal-approval note."
          />
          <QuickLinkCard
            href="/admin/tickets"
            icon={LifeBuoy}
            color="green"
            title="Support Tickets"
            description="Respond to open member and customer support requests."
          />
          <QuickLinkCard
            href="/admin/reports"
            icon={BarChart3}
            color="blue"
            title="Reports"
            description="Joining totals, collections, member status breakdown, and achievers."
          />
          <QuickLinkCard
            href="/admin/audit-log"
            icon={ScrollText}
            color="purple"
            title="Audit Log"
            description="A record of every sensitive admin action taken on this platform."
          />
          <QuickLinkCard
            href="/admin/security-administration"
            icon={ShieldAlert}
            color="rose"
            title="Security & Administration"
            description="Admin accounts, sub admins, login history, and audit trails."
          />
          <QuickLinkCard
            href="/admin/settings"
            icon={Settings}
            color="teal"
            title="Settings"
            description="Registration pricing and other platform-wide configuration."
          />
        </div>
      </div>
    </div>
  );
}

function QuickLinkCard({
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
