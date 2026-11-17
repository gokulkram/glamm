import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Coins, Award, IndianRupee } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { getMemberPayments } from "@/lib/member-payments";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BackToDashboardLink } from "@/components/dashboard/back-to-dashboard-link";
import { StatCard } from "@/components/ui/stat-card";

export default async function IncomePage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/income");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [treePlacement, teamContacts, silverApproved, goldenApproved, bonusApproved, { totalReceived }] = await Promise.all([
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
    prisma.silverPointLedger.aggregate({ where: { userId: user.id, status: "APPROVED" }, _sum: { points: true } }),
    prisma.goldenPointLedger.aggregate({ where: { userId: user.id, status: "APPROVED" }, _sum: { points: true } }),
    prisma.bonusPointLedger.aggregate({ where: { userId: user.id, status: "APPROVED" }, _sum: { points: true } }),
    getMemberPayments(user.id),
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
      <h1 className="text-2xl font-semibold text-navy-900">Income</h1>
      <p className="mt-1 text-sm text-navy-600">Everything you&apos;ve earned so far, in one place.</p>

      <section className="mt-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">Real money received (₹)</h2>
        <p className="mt-1 text-xs text-navy-500">
          Payments the organization has recorded as paid to you — see{" "}
          <Link href="/dashboard/payments" className="underline">Payments</Link> for the full list.
        </p>
        <div className="mt-3 max-w-xs">
          <StatCard icon={IndianRupee} label="Total received to date" value={`₹${totalReceived.toLocaleString("en-IN")}`} color="green" />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">Points earned (non-monetary)</h2>
        <p className="mt-1 text-xs text-navy-500">
          Recognition points only — not a reward, payout, or promise of income. See{" "}
          <Link href="/dashboard/points" className="underline">Points history</Link> for every entry.
        </p>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <StatCard icon={Coins} label="Silver Points" value={silverApproved._sum.points ?? 0} color="amber" />
          <StatCard icon={Coins} label="Golden Points" value={goldenApproved._sum.points ?? 0} color="purple" />
          <StatCard icon={Award} label="Bonus Points" value={bonusApproved._sum.points ?? 0} color="pink" />
        </div>
      </section>
    </MemberPageShell>
  );
}
