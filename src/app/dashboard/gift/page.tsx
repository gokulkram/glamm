import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Trophy, Gem } from "lucide-react";
import {
  STAR_TIERS,
  GOLDEN_POINT_VALUE_INR,
  JOURNEY_PRIZES,
  PAYOUT_KIND,
  highestStarTier,
  getJourneyResult,
  inr,
} from "@/lib/benefit-achiever";

/** Total Golden Point positions in the 9-row structure (3^8 sets of 3), as shown on My Award. */
const GOLDEN_POINTS_TOTAL = 6561;
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { getMemberSummary } from "@/lib/member-summary";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";

/**
 * How each Quick Achiever prize is shown here. The points needed for each stage
 * come from JOURNEY_PRIZES (lib/benefit-achiever) — the same rule the admin
 * Benefit Achiever uses — so this page can never disagree with the real result.
 */
const STAGE_DISPLAY: Record<number, { prize: string; image: string }> = {
  1: { prize: "Maruti Car", image: "/gift-samples/car.svg" },
  2: { prize: "Honda", image: "/gift-samples/bike.svg" },
  3: { prize: "Scooty", image: "/gift-samples/scooter.svg" },
  4: { prize: "Mobile", image: "/gift-samples/mobile.svg" },
};
// Gift values also come from JOURNEY_PRIZES, so they match the admin side.
const STAGES = JOURNEY_PRIZES.map((p) => ({
  stage: p.stage,
  silverPoints: p.silver,
  totalBonusPoints: p.bonus,
  value: inr(p.valueInr),
  ...STAGE_DISPLAY[p.stage]!,
}));

export default async function GiftPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/gift");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [treePlacement, teamContacts, selfSummary, journey, giftsGiven] = await Promise.all([
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
    isMember ? getMemberSummary(user.id, true) : null,
    isMember ? getJourneyResult(user.id) : null,
    isMember
      ? prisma.benefitPayout.findMany({ where: { userId: user.id, kind: PAYOUT_KIND.TIER_GIFT }, select: { tier: true, paidAt: true } })
      : [],
  ]);

  // Confirm Gift: Stage One (star gifts) and Stage Two (Golden Points), same rules as admin Benefit Achiever.
  const silverTotal = selfSummary?.stats.silverPoints ?? 0;
  const bonusTotal = selfSummary?.stats.totalBonusPoints ?? 0;
  const goldenTotal = selfSummary?.stats.goldenPoints ?? 0;
  const myStarTier = highestStarTier(silverTotal, bonusTotal);
  const givenByTier = new Map(giftsGiven.map((g) => [g.tier, g.paidAt]));

  // Quick Achiever: Silver and Total Bonus Points (all accounts, incl. re-entry) earned within the
  // 50-day journey — the same result the admin Benefit Achiever records. A stage needs BOTH.
  const mySilver = journey?.silver ?? 0;
  const myTotalBonus = journey?.bonus ?? 0;
  const reachedStage = (s: (typeof STAGES)[number]) => mySilver >= s.silverPoints && myTotalBonus >= s.totalBonusPoints;
  const myStage = journey?.prize ? STAGES.find((s) => s.stage === journey.prize!.stage) ?? null : null;
  const deadline = journey?.endsAt ?? null;
  const daysLeft = deadline ? Math.max(0, Math.ceil((deadline.getTime() - Date.now()) / (24 * 60 * 60 * 1000))) : null;

  return (
    <MemberPageShell
      name={user.name}
      memberId={user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      {/* ---------- Confirm Gift ---------- */}
      <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-navy-900 via-indigo-800 to-purple-800 px-6 py-5 text-center text-white shadow-sm">
        <h1 className="text-lg font-bold tracking-wide sm:text-xl">🎁 CONFIRM GIFT</h1>
      </div>

      {/* Stage One */}
      <section className="mt-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-navy-500">
          <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-xs font-bold text-gold-700">Stage One</span>
          Star Level, Silver Points &amp; Total Bonus Points
        </h2>
        {isMember && (
          <p className="mt-1 text-xs text-navy-500">
            You have <span className="font-semibold text-navy-900">{silverTotal.toLocaleString("en-IN")}</span> Silver and{" "}
            <span className="font-semibold text-navy-900">{bonusTotal.toLocaleString("en-IN")}</span> Bonus Points
            {myStarTier ? (
              <>
                {" "}· you&apos;ve reached <span className="font-semibold text-green-700">{myStarTier.stars} STAR</span>.
              </>
            ) : (
              " · you haven't reached 3 STAR yet."
            )}
          </p>
        )}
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
                  {isMember && <th className="px-4 py-3 font-medium">Your status</th>}
                </tr>
              </thead>
              <tbody>
                {STAR_TIERS.map((t) => {
                  const reached = !!myStarTier && myStarTier.tier >= t.tier;
                  const givenOn = givenByTier.get(t.tier);
                  return (
                    <tr key={t.tier} className={`border-t border-navy-100 ${reached ? "bg-green-50/50" : ""}`}>
                      <td className="px-4 py-3 text-navy-500">{t.tier}</td>
                      <td className="px-4 py-3 font-medium text-navy-900">
                        <span className="flex items-center gap-1.5">
                          <Trophy size={14} className="text-gold-500" />
                          {t.stars} STAR
                        </span>
                      </td>
                      <td className="px-4 py-3 text-navy-700">{t.silver.toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3 text-navy-700">{t.bonus.toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3 font-semibold text-navy-900">{inr(t.giftInr)}</td>
                      {isMember && (
                        <td className="px-4 py-3">
                          {givenOn ? (
                            <span className="whitespace-nowrap rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">
                              Given {givenOn.toLocaleDateString("en-IN")}
                            </span>
                          ) : reached ? (
                            <span className="whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-700">Reached</span>
                          ) : (
                            <span className="text-xs text-navy-400">—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Stage Two */}
      <section className="mt-8">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-navy-500">
          <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-purple-700">Stage Two</span>
          Golden Points
        </h2>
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
                  <td className="px-4 py-3 text-navy-700">{GOLDEN_POINTS_TOTAL.toLocaleString("en-IN")}</td>
                  <td className="px-4 py-3 text-navy-700">{inr(GOLDEN_POINT_VALUE_INR)}</td>
                  <td className="px-4 py-3 font-medium text-navy-900">{inr(GOLDEN_POINTS_TOTAL * GOLDEN_POINT_VALUE_INR)}</td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1.5 font-semibold text-navy-900">
                      <Gem size={14} className="text-purple-500" />
                      {goldenTotal.toLocaleString("en-IN")}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-navy-900">{inr(goldenTotal * GOLDEN_POINT_VALUE_INR)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ---------- Quick Achiever (existing) ---------- */}
      <div className="mt-10 overflow-hidden rounded-2xl bg-gradient-to-r from-gold-500 to-amber-600 px-6 py-5 text-center text-white shadow-sm">
        <h2 className="text-lg font-bold tracking-wide sm:text-xl">
          🎁 GIFT ONLY FOR QUICK ACHIEVER (50 DAYS)
        </h2>
      </div>

      {isMember && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy-100 bg-white p-4 text-sm shadow-sm">
          <div>
            <span className="font-semibold text-navy-900">{mySilver.toLocaleString("en-IN")}</span>{" "}
            <span className="text-navy-600">Silver Points</span>
            <span className="mx-1.5 text-navy-300">·</span>
            <span className="font-semibold text-navy-900">{myTotalBonus.toLocaleString("en-IN")}</span>{" "}
            <span className="text-navy-600">Total Bonus Points accumulated</span>
          </div>
          <div className="text-navy-600">
            {daysLeft !== null ? (
              daysLeft > 0 ? (
                <>
                  <span className="font-semibold text-navy-900">{daysLeft}</span> day{daysLeft === 1 ? "" : "s"} left
                  in your 50-day journey
                </>
              ) : (
                "Your 50-day journey has ended"
              )
            ) : null}
          </div>
          <div>
            {myStage ? (
              <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                Currently qualifies for Stage {myStage.stage}
              </span>
            ) : (
              <span className="rounded-full bg-navy-50 px-3 py-1 text-xs font-medium text-navy-500">
                No stage reached yet
              </span>
            )}
          </div>
        </div>
      )}

      <div className="mt-6 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-premium">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-3 font-medium">Stage</th>
              <th className="px-4 py-3 font-medium">Silver Points</th>
              <th className="px-4 py-3 font-medium">Total Bonus Points</th>
              <th className="px-4 py-3 font-medium">Prize (any one)*</th>
              <th className="px-4 py-3 font-medium">Gift Value*</th>
            </tr>
          </thead>
          <tbody>
            {STAGES.map((row) => {
              const reached = isMember && reachedStage(row);
              return (
                <tr key={row.stage} className={`border-t border-navy-100 ${reached ? "bg-green-50/50" : ""}`}>
                  <td className="px-4 py-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold-100 text-xs font-bold text-gold-700">
                      {row.stage}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-navy-900">{row.silverPoints.toLocaleString("en-IN")}</td>
                  <td className="px-4 py-3 font-medium text-navy-900">{row.totalBonusPoints.toLocaleString("en-IN")}</td>
                  <td className="px-4 py-3 text-navy-800">
                    <span className="flex items-center gap-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={row.image}
                        alt={`Sample image — ${row.prize}`}
                        className="h-10 w-14 shrink-0 rounded-md border border-navy-100 object-cover"
                      />
                      <span className="flex items-center gap-1.5">
                        <Trophy size={14} className="text-gold-500" />
                        {row.prize}
                      </span>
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

      <p className="mt-4 text-xs text-navy-500">
        * A stage needs both its Silver Points and its Total Bonus Points (your main account plus every
        re-entry registration), earned within the 50-day journey window. Only one prize per member, at the
        highest stage reached.
        Gifts are not cash, not withdrawable funds, and not a promise of income — any reward tied to
        Silver Points is disabled pending legal review of the compensation plan. See{" "}
        <a href="/terms" className="underline">Terms &amp; Conditions</a>.
      </p>
    </MemberPageShell>
  );
}
