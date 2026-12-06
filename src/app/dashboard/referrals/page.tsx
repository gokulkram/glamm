import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { CheckCircle2, XCircle, Users, Hourglass } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { maskName } from "@/lib/registration/mask";
import { ShareReferralLink } from "@/components/tree/share-referral-link";
import { LegFormCard, type LegSlot } from "@/components/tree/leg-form-card";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BackToDashboardLink } from "@/components/dashboard/back-to-dashboard-link";
import { StatCard } from "@/components/ui/stat-card";

export default async function MyReferralsPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { welcome } = await searchParams;
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/referrals");
  if (session.user.role !== "MEMBER") redirect("/dashboard");

  const referralLink = `${process.env.NEXTAUTH_URL ?? ""}/register/referral?ref=${session.user.memberId}`;

  const [referrals, placement, selfUser, teamContacts] = await Promise.all([
    prisma.referralRelationship.findMany({
      where: { referrerId: session.user.id },
      include: { referee: { include: { orders: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.treePlacement.findUnique({
      where: { userId: session.user.id },
      include: { children: { include: { user: true }, orderBy: { position: "asc" } } },
    }),
    prisma.user.findUniqueOrThrow({ where: { id: session.user.id }, select: { status: true, role: true } }),
    getChatContacts(session.user.id),
  ]);

  const referralIdIsActive = selfUser.role === "MEMBER" && selfUser.status === "ACTIVE";
  const successfulReferrals = referrals.filter((r) => r.referee.orders.some((o) => o.status === "PAID"));
  const pendingReferrals = referrals.filter((r) => !r.referee.orders.some((o) => o.status === "PAID"));
  const paidCount = successfulReferrals.length;

  const legSlots: LegSlot[] = [1, 2, 3].map((position) => {
    const child = placement?.children.find((c) => c.position === position);
    return child
      ? {
          position,
          filled: true,
          memberId: child.user.memberId,
          name: maskName(child.user.name),
          photoUrl: child.user.photoUrl,
          status: child.user.status,
        }
      : { position, filled: false };
  });

  return (
    <MemberPageShell
      name={session.user.name}
      memberId={session.user.memberId}
      isMember
      level={placement?.level ?? null}
      teamContacts={teamContacts}
    >
      <BackToDashboardLink />
      {welcome === "1" && (
        <div className="mb-5 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-purple-50 px-5 py-4">
          <ol className="flex flex-wrap gap-2 text-xs font-medium">
            <li className="rounded-full bg-green-100 px-3 py-1 text-green-800">1. Payment ✓</li>
            <li className="rounded-full bg-green-100 px-3 py-1 text-green-800">2. Product</li>
            <li className="rounded-full bg-navy-900 px-3 py-1 text-white">3. Share referral link</li>
          </ol>
          <p className="mt-3 text-base font-semibold text-navy-900">You&apos;re all set! Now share your referral link</p>
          <p className="mt-0.5 text-sm text-navy-600">
            Copy it or send it on WhatsApp below — everyone who joins with it becomes your referral.
          </p>
        </div>
      )}
      <h1 className="text-2xl font-semibold text-navy-900">My referral links</h1>

      <div className="mt-4 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">My Referral ID</h2>
        <p className="mt-2 font-mono text-lg text-navy-900">{session.user.memberId}</p>
        <p className="mt-1 text-xs text-navy-500">
          This is the same as your Member ID — it&apos;s permanent and never changes, so there&apos;s
          nothing to generate. Anyone who signs up using it (or the link below) becomes your referral.
        </p>
        <div className="mt-3 flex items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-navy-500">Referral ID Status</span>
          {referralIdIsActive ? (
            <span className="flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">
              <CheckCircle2 size={13} />
              Active — your link works for new signups
            </span>
          ) : (
            <span className="flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-medium text-rose-700">
              <XCircle size={13} />
              Inactive — your account must be ACTIVE for your link to work
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">Copy / Share Referral Link</h2>
        <div className="mt-3">
          <ShareReferralLink link={referralLink} />
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard icon={Users} label="Total referrals" value={referrals.length} color="blue" />
        <StatCard icon={CheckCircle2} label="Successful Referrals" value={successfulReferrals.length} color="green" />
        <StatCard icon={Hourglass} label="Pending Referrals" value={pendingReferrals.length} color="amber" />
      </div>

      {placement && (
        <>
          <h2 className="mt-10 text-lg font-semibold text-navy-900">Your 3 legs</h2>
          <p className="mt-1 text-sm text-navy-600">
            Your 3 direct placement slots. Register or share your link to fill an open one.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {legSlots.map((slot) => (
              <LegFormCard
                key={slot.position}
                slot={slot}
                registerHref={`/register/referral?ref=${session.user.memberId}`}
                shareLink={referralLink}
                viewerUserId={session.user.id}
              />
            ))}
          </div>
        </>
      )}

      <h2 className="mt-10 text-lg font-semibold text-navy-900">Referral History</h2>
      <p className="mt-1 text-sm text-navy-600">
        {referrals.length} referred, {paidCount} successful. Referral
        attribution here is separate from tree placement — see{" "}
        <a href="/dashboard/tree" className="underline">My Tree View</a>.
      </p>

      <div className="mt-4 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Member</th>
              <th className="px-4 py-2 font-medium">Account status</th>
              <th className="px-4 py-2 font-medium">Referral outcome</th>
              <th className="px-4 py-2 font-medium">Referred on</th>
            </tr>
          </thead>
          <tbody>
            {referrals.map((r) => {
              const successful = r.referee.orders.some((o) => o.status === "PAID");
              return (
                <tr key={r.id} className="border-t border-navy-100">
                  <td className="px-4 py-2 text-navy-900">
                    {maskName(r.referee.name)}{" "}
                    <span className="font-mono text-xs text-navy-500">{r.referee.memberId}</span>
                  </td>
                  <td className="px-4 py-2 text-navy-700">{r.referee.status}</td>
                  <td className="px-4 py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        successful ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {successful ? "Successful" : "Pending"}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-navy-700">{r.createdAt.toLocaleDateString("en-IN")}</td>
                </tr>
              );
            })}
            {referrals.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-navy-500">
                  No one has used your referral link yet.
                </td>
              </tr>
            )}
          </tbody>
          </table>
        </div>
      </div>
    </MemberPageShell>
  );
}
