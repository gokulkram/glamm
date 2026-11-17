import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { IdCard, Activity, Receipt, Share2, Layers, Coins, Award, ArrowRight } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { getMemberSummary } from "@/lib/member-summary";
import { ChatGallerySidebar } from "@/components/dashboard/chat-gallery-sidebar";
import { JourneyCountdown } from "@/components/dashboard/journey-countdown";
import { MemberStatCard } from "@/components/dashboard/member-stat-card";
import { MemberSummaryCard } from "@/components/dashboard/member-summary-card";
import { LegFormCard, type LegSlot } from "@/components/tree/leg-form-card";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session) redirect("/login");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [paidOrderCount, teamContacts, selfSummary, placementWithChildren, referral, selfUser] =
    await Promise.all([
      prisma.order.count({ where: { userId: user.id, status: "PAID" } }),
      isMember ? getChatContacts(user.id) : [],
      isMember ? getMemberSummary(user.id, true) : null,
      isMember
        ? prisma.treePlacement.findUnique({
            where: { userId: user.id },
            include: { children: { include: { user: true }, orderBy: { position: "asc" } } },
          })
        : null,
      isMember
        ? prisma.referralRelationship.findUnique({
            where: { refereeId: user.id },
            select: { referrerId: true },
          })
        : null,
      isMember ? prisma.user.findUnique({ where: { id: user.id }, select: { createdAt: true } }) : null,
    ]);

  const referrerSummary = referral ? await getMemberSummary(referral.referrerId, false) : null;

  const directReferralCount = placementWithChildren?.children.length ?? 0;
  const silverBalance = selfSummary?.stats.silverPoints ?? 0;
  const silverPendingBalance = selfSummary?.stats.silverPendingPoints ?? 0;
  const goldenBalance = selfSummary?.stats.goldenPoints ?? 0;
  const bonusBalance = selfSummary?.stats.bonusPoints ?? 0;
  const treePlacement = placementWithChildren;

  const legSlots: LegSlot[] = [1, 2, 3].map((position) => {
    const child = placementWithChildren?.children.find((c) => c.position === position);
    return child
      ? {
          position,
          filled: true,
          memberId: child.user.memberId,
          name: child.user.name,
          photoUrl: child.user.photoUrl,
          status: child.user.status,
        }
      : { position, filled: false };
  });
  const referralLink = `${process.env.NEXTAUTH_URL ?? ""}/register/referral?ref=${user.memberId}`;

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-start justify-between gap-4 overflow-hidden rounded-2xl bg-gradient-to-r from-navy-900 via-indigo-800 to-purple-800 px-6 py-8 text-white shadow-sm sm:px-8">
        <div>
          <h1 className="text-2xl font-semibold">Welcome back, {(user.name ?? "there").split(" ")[0]}</h1>
          <p className="mt-1 text-sm text-white/80">
            {user.memberId} · {isMember ? `Level ${treePlacement?.level ?? "-"} of 10` : "Customer account"}
          </p>
        </div>
        {isMember && selfUser && (
          <JourneyCountdown registeredAt={selfUser.createdAt.toISOString()} journeyDays={50} />
        )}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_280px]">
        <div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MemberStatCard icon={IdCard} label="Member ID" value={user.memberId} color="blue" />
            <MemberStatCard
              icon={Activity}
              label="Account status"
              value={user.status}
              caption={user.status === "ACTIVE" ? "Good Standing" : "Needs attention"}
              color="green"
            />
            <MemberStatCard icon={Receipt} label="Total paid orders" value={String(paidOrderCount)} caption="Completed" color="amber" />
            {isMember && (
              <>
                <MemberStatCard
                  icon={Share2}
                  label="Direct referrals"
                  value={String(directReferralCount)}
                  caption="Members"
                  color="pink"
                  href="/dashboard/referrals"
                />
                <MemberStatCard
                  icon={Layers}
                  label="Tree level"
                  value={`${treePlacement?.level ?? "-"} / 10`}
                  caption="Current Level"
                  color="teal"
                  href="/dashboard/tree-levels"
                />
                <MemberStatCard
                  icon={Coins}
                  label="Silver Points"
                  value={silverPendingBalance > 0 ? `${silverBalance} (+${silverPendingBalance} pending)` : String(silverBalance)}
                  caption="Available"
                  color="amber"
                  href="/dashboard/points"
                />
                <MemberStatCard icon={Coins} label="Golden Points" value={String(goldenBalance)} caption="Available" color="purple" href="/dashboard/points" />
                <MemberStatCard icon={Award} label="Bonus Points" value={String(bonusBalance)} caption="Available" color="pink" href="/dashboard/points" />
              </>
            )}
          </div>

          {isMember && (
            <div className="mt-8 flex flex-wrap gap-2">
              <Link href="/dashboard/points" className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm font-medium text-navy-700 hover:bg-navy-50">
                Points History
              </Link>
              <Link href="/dashboard/referrals" className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm font-medium text-navy-700 hover:bg-navy-50">
                My referral links
              </Link>
              <Link href="/dashboard/register/member-created" className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm font-medium text-navy-700 hover:bg-navy-50">
                Register a customer
              </Link>
              <Link href="/dashboard/register/re-registration" className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm font-medium text-navy-700 hover:bg-navy-50">
                Re-registration
              </Link>
              <Link href="/dashboard/my-registration" className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm font-medium text-navy-700 hover:bg-navy-50">
                My Registration
              </Link>
              <Link href="/dashboard/my-downloads" className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm font-medium text-navy-700 hover:bg-navy-50">
                My Downloads
              </Link>
              <Link href="/dashboard/achievements" className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm font-medium text-navy-700 hover:bg-navy-50">
                Achievements
              </Link>
              <Link href="/dashboard/recent-orders" className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm font-medium text-navy-700 hover:bg-navy-50">
                Recent orders
              </Link>
            </div>
          )}

          {isMember && selfSummary && (
            <div className="mt-10 grid gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-navy-100 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selfSummary.stats.photoUrl ?? DEFAULT_AVATAR}
                    alt=""
                    className="h-14 w-14 rounded-full border border-navy-100 object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold uppercase text-navy-900">{selfSummary.stats.name}</p>
                    <p className="font-mono text-sm text-indigo-600">{selfSummary.stats.memberId}</p>
                  </div>
                </div>

                <p className="mt-6 text-xs font-bold uppercase tracking-wide text-indigo-600">Your 3 referral links</p>
                <div className="mt-3 grid grid-cols-3 gap-3">
                  {legSlots.map((slot) => (
                    <LegFormCard
                      key={slot.position}
                      slot={slot}
                      registerHref={referralLink}
                      shareLink={referralLink}
                      viewerUserId={user.id}
                    />
                  ))}
                </div>
              </div>
              {referrerSummary ? (
                <MemberSummaryCard title="Your Referrer" stats={referrerSummary.stats} />
              ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-navy-200 bg-navy-50/40 p-5 text-center text-sm text-navy-500">
                  <p className="font-medium text-navy-700">No referrer</p>
                  <p className="mt-1 text-xs">You joined through Direct Entry, so there&apos;s no sponsor above you.</p>
                </div>
              )}
            </div>
          )}

          {isMember && (
            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl bg-gradient-to-r from-navy-900 to-indigo-900 px-6 py-6 text-white shadow-sm sm:px-8">
              <div>
                <h2 className="text-lg font-semibold">Unlock Higher Levels</h2>
                <p className="mt-1 text-sm text-white/70">Keep growing your network and earn more rewards.</p>
              </div>
              <Link
                href="/dashboard/level-chart"
                className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-white px-4 py-2 text-sm font-medium text-navy-900 shadow-sm transition-transform hover:-translate-y-0.5"
              >
                View Level Plan
                <ArrowRight size={14} />
              </Link>
            </div>
          )}
        </div>

        {isMember && <ChatGallerySidebar contacts={teamContacts} />}
      </div>
    </div>
  );
}

