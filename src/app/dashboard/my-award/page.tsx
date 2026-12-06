import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Award, Gem, Trophy } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { getMemberSummary } from "@/lib/member-summary";
import {
  STAR_TIERS as SHARED_STAR_TIERS,
  JOURNEY_PRIZES,
  GOLDEN_POINT_VALUE_INR,
  getJourneyResult,
  inr,
} from "@/lib/benefit-achiever";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";

// Shared with the admin Benefit Achiever pages so the two never disagree.
const STAR_TIERS = SHARED_STAR_TIERS.map((t) => ({
  tier: t.tier,
  starLabel: `${t.stars} STAR`,
  points: t.silver,
  bonusPoints: t.bonus,
  gift: inr(t.giftInr),
}));

const GOLDEN_POINTS_TOTAL = 6561;

const JOURNEY_STAGES = JOURNEY_PRIZES.map((p) => ({
  stage: p.stage,
  silverPoints: p.silver,
  bonusPoints: p.bonus,
  prize: p.prize,
  value: inr(p.valueInr),
}));

export default async function MyAwardPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/my-award");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [treePlacement, teamContacts, selfSummary, journey] = await Promise.all([
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
    isMember ? getMemberSummary(user.id, true) : null,
    isMember ? getJourneyResult(user.id) : null,
  ]);

  const mySilverPoints = selfSummary?.stats.silverPoints ?? 0;
  const myBonusPoints = selfSummary?.stats.totalBonusPoints ?? 0;
  const myGoldenPoints = selfSummary?.stats.goldenPoints ?? 0;
  const myGoldenValue = myGoldenPoints * GOLDEN_POINT_VALUE_INR;

  const myStarTier = [...STAR_TIERS].reverse().find((t) => mySilverPoints >= t.points && myBonusPoints >= t.bonusPoints) ?? null;

  // The 50-day prize only counts points earned by the end of day 50.
  const deadline = journey?.endsAt ?? null;
  const journeyEnded = journey?.ended ?? false;
  const daysLeft = deadline ? Math.max(0, Math.ceil((deadline.getTime() - Date.now()) / (24 * 60 * 60 * 1000))) : null;
  const journeySilver = journey?.silver ?? 0;
  const journeyBonus = journey?.bonus ?? 0;
  const myJourneyStage = journey?.prize ? JOURNEY_STAGES.find((s) => s.stage === journey.prize!.stage) ?? null : null;

  return (
    <MemberPageShell
      name={user.name}
      memberId={user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-navy-900 via-indigo-800 to-purple-800 px-6 py-6 text-white shadow-sm">
        <h1 className="flex items-center gap-2 text-lg font-bold tracking-wide sm:text-xl">
          <Award size={22} />
          My Award
        </h1>
        <p className="mt-1 text-sm text-white/80">
          Your current standing against each reward table, based on your Star Level, Silver Points,
          Total Bonus Points, and Golden Points to date.
        </p>
      </div>

      {/* Table 1 — Star Level / Silver Point / Total Bonus Point / Gifts */}
      <div className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">
          Star Level, Silver Points &amp; Total Bonus Points
        </h2>
        <p className="mt-1 text-xs text-navy-500">Based on the Star Level, Silver Points, and Total Bonus Points you&apos;ve accumulated to date.</p>

        <div className="mt-3 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-premium">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-3 font-medium">S.No</th>
                <th className="px-4 py-3 font-medium">Star Level</th>
                <th className="px-4 py-3 font-medium">Silver Point</th>
                <th className="px-4 py-3 font-medium">Total Bonus Point</th>
                <th className="px-4 py-3 font-medium">Gifts</th>
              </tr>
            </thead>
            <tbody>
              {STAR_TIERS.map((row) => {
                const reached = isMember && mySilverPoints >= row.points && myBonusPoints >= row.bonusPoints;
                return (
                  <tr key={row.tier} className={`border-t border-navy-100 ${reached ? "bg-green-50/50" : ""}`}>
                    <td className="px-4 py-3 text-navy-500">{row.tier}</td>
                    <td className="px-4 py-3 font-medium text-navy-900">
                      <span className="flex items-center gap-1.5">
                        <Trophy size={14} className="text-gold-500" />
                        {row.starLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-navy-700">{row.points.toLocaleString()}</td>
                    <td className="px-4 py-3 text-navy-700">{row.bonusPoints.toLocaleString()}</td>
                    <td className="px-4 py-3 font-semibold text-navy-900">{row.gift}</td>
                  </tr>
                );
              })}
            </tbody>
            </table>
          </div>
        </div>

        {isMember && (
          <p className="mt-2 text-xs text-navy-500">
            {myStarTier ? (
              <>You currently qualify for <span className="font-semibold text-navy-900">{myStarTier.starLabel}</span>.</>
            ) : (
              "You haven't reached the first star tier yet."
            )}
          </p>
        )}
      </div>

      {/* Table 2 — Golden Points worth */}
      <div className="mt-10">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">Golden Points</h2>
        <p className="mt-1 text-xs text-navy-500">Based on the Golden Points you&apos;ve earned so far.</p>

        <div className="mt-3 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-premium">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-3 font-medium">Total No. of Golden Points</th>
                <th className="px-4 py-3 font-medium">Per Golden Point Value</th>
                <th className="px-4 py-3 font-medium">Total Golden Points Worth</th>
                <th className="px-4 py-3 font-medium">Earned Golden Points</th>
                <th className="px-4 py-3 font-medium">Current Value</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-navy-100">
                <td className="px-4 py-3 text-navy-700">{GOLDEN_POINTS_TOTAL.toLocaleString()}</td>
                <td className="px-4 py-3 text-navy-700">₹{GOLDEN_POINT_VALUE_INR}</td>
                <td className="px-4 py-3 font-medium text-navy-900">
                  ₹{(GOLDEN_POINTS_TOTAL * GOLDEN_POINT_VALUE_INR).toLocaleString("en-IN")}
                </td>
                <td className="px-4 py-3">
                  <span className="flex items-center gap-1.5 font-semibold text-navy-900">
                    <Gem size={14} className="text-purple-500" />
                    {myGoldenPoints}
                  </span>
                </td>
                <td className="px-4 py-3 font-semibold text-navy-900">₹{myGoldenValue.toLocaleString("en-IN")}</td>
              </tr>
            </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Table 3 — 50-day journey stages */}
      <div className="mt-10">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">50-Day Journey Prizes</h2>
        <p className="mt-1 text-xs text-navy-500">
          A member who earns the points below within the first 50 days of registration receives the
          corresponding prize. Below the lowest level at the end of 50 days, no prize is awarded.
        </p>

        {isMember && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy-100 bg-white p-4 text-sm shadow-sm">
            <div>
              <span className="font-semibold text-navy-900">{journeySilver.toLocaleString()}</span>{" "}
              <span className="text-navy-600">Silver</span> ·{" "}
              <span className="font-semibold text-navy-900">{journeyBonus.toLocaleString()}</span>{" "}
              <span className="text-navy-600">Bonus</span>{" "}
              <span className="text-xs text-navy-400">{journeyEnded ? "(by day 50)" : "(so far)"}</span>
            </div>
            <div className="text-navy-600">
              {daysLeft !== null ? (
                journeyEnded ? (
                  "Your 50-day journey has ended"
                ) : (
                  <>
                    <span className="font-semibold text-navy-900">{daysLeft}</span> day{daysLeft === 1 ? "" : "s"} left
                  </>
                )
              ) : null}
            </div>
            <div>
              {myJourneyStage ? (
                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                  Qualifies for Stage {myJourneyStage.stage}
                </span>
              ) : journeyEnded ? (
                <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-medium text-rose-700">
                  Journey ended — no prize
                </span>
              ) : (
                <span className="rounded-full bg-navy-50 px-3 py-1 text-xs font-medium text-navy-500">
                  No stage reached yet
                </span>
              )}
            </div>
          </div>
        )}

        <div className="mt-3 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-premium">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-3 font-medium">Stage</th>
                <th className="px-4 py-3 font-medium">Silver Point</th>
                <th className="px-4 py-3 font-medium">Bonus Point*</th>
                <th className="px-4 py-3 font-medium">Prize (any one)*</th>
                <th className="px-4 py-3 font-medium">Gift Value*</th>
              </tr>
            </thead>
            <tbody>
              {JOURNEY_STAGES.map((row) => {
                const reached = isMember && journeySilver >= row.silverPoints && journeyBonus >= row.bonusPoints;
                return (
                  <tr key={row.stage} className={`border-t border-navy-100 ${reached ? "bg-green-50/50" : ""}`}>
                    <td className="px-4 py-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold-100 text-xs font-bold text-gold-700">
                        {row.stage}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-navy-900">{row.silverPoints.toLocaleString()}</td>
                    <td className="px-4 py-3 font-medium text-navy-900">{row.bonusPoints.toLocaleString()}</td>
                    <td className="px-4 py-3 text-navy-800">
                      <span className="flex items-center gap-1.5">
                        <Trophy size={14} className="text-gold-500" />
                        {row.prize}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-navy-900">{row.value}</td>
                  </tr>
                );
              })}
            </tbody>
            </table>
          </div>
        </div>
      </div>

      <p className="mt-6 text-xs text-navy-500">
        * Gifts, Golden Point payments and prizes are given by the company after your points are
        checked, and are handed over outside this website. You&apos;ll get a notification when one is
        given. Points themselves are not cash and can&apos;t be withdrawn, and they are not a promise
        of income. The company may change these figures or rules. See{" "}
        <a href="/terms" className="underline">Terms &amp; Conditions</a>.
      </p>
    </MemberPageShell>
  );
}
