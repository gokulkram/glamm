import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Wallet as WalletIcon, Download, Upload, Hourglass } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { getWalletSummary } from "@/lib/wallet";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BackToDashboardLink } from "@/components/dashboard/back-to-dashboard-link";
import { StatCard } from "@/components/ui/stat-card";

export default async function WalletPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/wallet");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [treePlacement, teamContacts, wallet] = await Promise.all([
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
    getWalletSummary(user.id),
  ]);

  return (
    <MemberPageShell
      name={user.name}
      memberId={user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <BackToDashboardLink />
      <h1 className="text-2xl font-semibold text-navy-900">Wallet</h1>
      <p className="mt-1 text-sm text-navy-600">
        A summary of real money received and withdrawn — not a stored balance you can spend here,
        just the running total of what&apos;s already happened.
      </p>

      <div className="mt-6 max-w-xs rounded-2xl border border-navy-100 bg-white p-6 shadow-premium">
        <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Net balance received</p>
        <p className="mt-1 text-3xl font-bold text-navy-900">₹{wallet.netBalance.toLocaleString("en-IN")}</p>
        <p className="mt-1 text-xs text-navy-500">Payments received minus withdrawals already paid out</p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard icon={Download} label="Total received" value={`₹${wallet.totalReceived.toLocaleString("en-IN")}`} color="green" />
        <StatCard icon={Upload} label="Total withdrawn" value={`₹${wallet.totalWithdrawn.toLocaleString("en-IN")}`} color="blue" />
        <StatCard icon={Hourglass} label="Pending + approved withdrawals" value={`₹${(wallet.pendingWithdrawalAmount + wallet.approvedWithdrawalAmount).toLocaleString("en-IN")}`} color="amber" />
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        <Link href="/dashboard/payments" className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm font-medium text-navy-700 hover:bg-navy-50">
          <WalletIcon size={14} className="mr-1.5 inline" />
          Payments received
        </Link>
        <Link href="/dashboard/withdrawals" className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm font-medium text-navy-700 hover:bg-navy-50">
          Withdraw History
        </Link>
      </div>
    </MemberPageShell>
  );
}
