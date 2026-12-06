import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Star, Gem, Car, CheckCircle2, Lock, Infinity as InfinityIcon } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  STAR_TIERS,
  JOURNEY_PRIZES,
  JOURNEY_DAYS,
  GOLDEN_POINT_VALUE_INR,
  GOLDEN_PAYOUT_THRESHOLD_INR,
  PAYOUT_KIND,
  highestStarTier,
  getAllPointTotals,
  getJourneyResults,
  inr,
} from "@/lib/benefit-achiever";
import { BenefitPayoutButton } from "@/components/admin/benefit-payout-button";

type Tab = 1 | 2 | 3 | 4 | 5 | 6;

const th = "px-4 py-2 font-medium";
const td = "px-4 py-3 align-top";

function MemberCell({ id, memberId, name }: { id: string; memberId: string; name: string }) {
  return (
    <td className={td}>
      <Link href={`/admin/members/${id}`} className="font-medium text-navy-900 hover:underline">
        {name}
      </Link>
      <p className="text-xs text-navy-500">{memberId}</p>
    </td>
  );
}

function Table({ head, empty, children }: { head: string[]; empty: boolean; children: React.ReactNode }) {
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-navy-100 bg-white">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>{head.map((h) => <th key={h} className={th}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {children}
            {empty && (
              <tr>
                <td colSpan={head.length} className="px-4 py-8 text-center text-navy-500">
                  No members meet these criteria yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** One-line note under each page heading saying which points that page counts. */
function CountingRule({ children, locked }: { children: React.ReactNode; locked?: boolean }) {
  return (
    <p
      className={`mt-2 inline-flex items-start gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
        locked ? "bg-amber-50 text-amber-800" : "bg-sky-50 text-sky-800"
      }`}
    >
      {locked ? <Lock size={13} className="mt-0.5 shrink-0" /> : <InfinityIcon size={13} className="mt-0.5 shrink-0" />}
      <span>{children}</span>
    </p>
  );
}

const Given = ({ date }: { date: Date }) => (
  <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">
    <CheckCircle2 size={12} /> Given {date.toLocaleDateString("en-IN")}
  </span>
);

export default async function BenefitAchieverPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; member?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/benefit-achiever");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { tab: rawTab, member: memberFilter } = await searchParams;
  const tab = ([1, 2, 3, 4, 5, 6].includes(Number(rawTab)) ? Number(rawTab) : 1) as Tab;

  const [totals, journeyResults, payouts] = await Promise.all([
    getAllPointTotals(),
    getJourneyResults(),
    prisma.benefitPayout.findMany({ orderBy: { paidAt: "desc" } }),
  ]);
  const journeyWinners = journeyResults.filter((r) => r.prize);

  // Highest star tier per member: a member appears only on the page of the highest tier they've reached.
  const tierOf = new Map<string, number>();
  for (const [userId, t] of totals) {
    const reached = highestStarTier(t.silver, t.bonus);
    if (reached) tierOf.set(userId, reached.tier);
  }
  const goldenHolders = [...totals].filter(([, t]) => t.golden > 0).map(([id]) => id);

  const counts: Record<Tab, number> = {
    1: [...tierOf.values()].filter((t) => t === 1).length,
    2: [...tierOf.values()].filter((t) => t === 2).length,
    3: [...tierOf.values()].filter((t) => t === 3).length,
    4: [...tierOf.values()].filter((t) => t === 4).length,
    5: goldenHolders.length,
    6: journeyWinners.length,
  };

  // Load only the people the current tab needs.
  const idsForTab =
    tab <= 4 ? [...tierOf].filter(([, t]) => t === tab).map(([id]) => id) : tab === 5 ? goldenHolders : journeyWinners.map((r) => r.userId);
  const historyIds = tab === 5 ? payouts.filter((p) => p.kind === PAYOUT_KIND.GOLDEN).map((p) => p.userId) : [];
  const users = await prisma.user.findMany({
    where: { id: { in: [...new Set([...idsForTab, ...historyIds])] }, role: { in: ["MEMBER", "CUSTOMER"] } },
    select: { id: true, memberId: true, name: true },
  });
  const userById = new Map(users.map((u) => [u.id, u]));
  const payoutsOf = (userId: string, kind: string) => payouts.filter((p) => p.userId === userId && p.kind === kind);

  const buttons: { tab: Tab; label: string; sub: string; icon: typeof Star }[] = [
    ...STAR_TIERS.map((t) => ({ tab: t.tier as Tab, label: `${t.stars} Star`, sub: `${inr(t.giftInr)} gift`, icon: Star })),
    { tab: 5, label: "Golden Points", sub: `${inr(GOLDEN_POINT_VALUE_INR)} per point`, icon: Gem },
    { tab: 6, label: `${JOURNEY_DAYS}-Day Prizes`, sub: "Car · Bike · Scooter · Mobile", icon: Car },
  ];

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Achiever</h1>
      <p className="mt-1 text-sm text-navy-600">Members who have reached a gift, Golden Points payment, or 50-day prize level.</p>

      {/* The six buttons */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {buttons.map((b) => {
          const active = b.tab === tab;
          return (
            <Link
              key={b.tab}
              href={`/admin/benefit-achiever?tab=${b.tab}`}
              className={`relative rounded-xl border p-4 transition-colors ${
                active ? "border-navy-900 bg-navy-900 text-white shadow-md" : "border-navy-100 bg-white text-navy-900 hover:border-navy-300"
              }`}
            >
              <span className={`text-[10px] font-semibold uppercase tracking-wide ${active ? "text-white/60" : "text-navy-400"}`}>Page {b.tab}</span>
              <span className="mt-1 flex items-center gap-1.5 text-sm font-bold">
                <b.icon size={15} className={active ? "text-amber-300" : "text-amber-500"} />
                {b.label}
              </span>
              <span className={`mt-0.5 block text-xs ${active ? "text-white/70" : "text-navy-500"}`}>{b.sub}</span>
              <span className={`absolute right-3 top-3 rounded-full px-2 py-0.5 text-xs font-bold ${active ? "bg-white/20" : "bg-navy-50 text-navy-700"}`}>
                {counts[b.tab]}
              </span>
            </Link>
          );
        })}
      </div>

      {/* Pages 1-4: star tiers */}
      {tab <= 4 &&
        (() => {
          const t = STAR_TIERS.find((x) => x.tier === tab)!;
          const next = STAR_TIERS.find((x) => x.tier === tab + 1);
          return (
            <section className="mt-8">
              <h2 className="text-lg font-semibold text-navy-900">
                Page {tab}: {t.stars} Star · {inr(t.giftInr)} gift
              </h2>
              <p className="mt-1 text-sm text-navy-600">
                Members with at least {t.silver.toLocaleString("en-IN")} Silver Points and {t.bonus.toLocaleString("en-IN")} Bonus Points
                {next ? ` who haven't yet reached ${next.stars} Star (they move to Page ${tab + 1} once they do)` : ""}.
              </p>
              <CountingRule>All-time Silver and Bonus Points: no time limit, keeps updating.</CountingRule>
              <Table head={["Member", "Silver", "Bonus", `${t.stars} Star gift`, "Earlier gifts"]} empty={idsForTab.length === 0}>
                {idsForTab.map((id) => {
                  const u = userById.get(id);
                  if (!u) return null;
                  const p = totals.get(id)!;
                  const gifts = payoutsOf(id, PAYOUT_KIND.TIER_GIFT);
                  const thisGift = gifts.find((g) => g.tier === tab);
                  const earlier = STAR_TIERS.filter((x) => x.tier < tab);
                  return (
                    <tr key={id} className="border-t border-navy-100">
                      <MemberCell {...u} />
                      <td className={`${td} tabular-nums`}>{p.silver.toLocaleString("en-IN")}</td>
                      <td className={`${td} tabular-nums`}>{p.bonus.toLocaleString("en-IN")}</td>
                      <td className={td}>
                        {thisGift ? <Given date={thisGift.paidAt} /> : <BenefitPayoutButton mode="tier" userId={id} tier={tab} label={`Record ${inr(t.giftInr)} gift`} />}
                      </td>
                      <td className={td}>
                        {earlier.length === 0 ? (
                          <span className="text-navy-400">—</span>
                        ) : (
                          <div className="space-y-1.5">
                            {earlier.map((e) => {
                              const g = gifts.find((x) => x.tier === e.tier);
                              return (
                                <div key={e.tier} className="flex items-center gap-2 text-xs">
                                  <span className="w-14 text-navy-500">{e.stars} Star</span>
                                  {g ? <Given date={g.paidAt} /> : <BenefitPayoutButton mode="tier" userId={id} tier={e.tier} label={`Record ${inr(e.giftInr)}`} />}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </Table>
            </section>
          );
        })()}

      {/* Page 5: Golden Points */}
      {tab === 5 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-navy-900">Page 5: Golden Points value</h2>
          <p className="mt-1 text-sm text-navy-600">
            Each Golden Point is worth {inr(GOLDEN_POINT_VALUE_INR)}. A payment can be recorded once the unpaid value is above{" "}
            {inr(GOLDEN_PAYOUT_THRESHOLD_INR)}. Pay the member outside this app, then record it here with the transaction ID.
          </p>
          <CountingRule>All-time Golden Points: no time limit, keeps updating.</CountingRule>
          <Table head={["Member", "Golden Points", "Total value", "Paid so far", "Unpaid", "Payment", "History"]} empty={goldenHolders.length === 0}>
            {goldenHolders
              .map((id) => {
                const golden = totals.get(id)!.golden;
                const value = golden * GOLDEN_POINT_VALUE_INR;
                const paid = payoutsOf(id, PAYOUT_KIND.GOLDEN).reduce((s, p) => s + Number(p.amountInr), 0);
                return { id, golden, value, paid, unpaid: value - paid };
              })
              .sort((a, b) => b.unpaid - a.unpaid)
              .map((r) => {
                const u = userById.get(r.id);
                if (!u) return null;
                return (
                  <tr key={r.id} className="border-t border-navy-100">
                    <MemberCell {...u} />
                    <td className={`${td} tabular-nums`}>{r.golden}</td>
                    <td className={`${td} font-semibold tabular-nums`}>{inr(r.value)}</td>
                    <td className={`${td} tabular-nums`}>{inr(r.paid)}</td>
                    <td className={`${td} font-semibold tabular-nums ${r.unpaid > GOLDEN_PAYOUT_THRESHOLD_INR ? "text-green-700" : "text-navy-700"}`}>{inr(r.unpaid)}</td>
                    <td className={td}>
                      {r.unpaid > GOLDEN_PAYOUT_THRESHOLD_INR ? (
                        <BenefitPayoutButton mode="golden" userId={r.id} maxAmount={r.unpaid} label="Pay" />
                      ) : (
                        <span className="text-xs text-navy-400">Opens above {inr(GOLDEN_PAYOUT_THRESHOLD_INR)}</span>
                      )}
                    </td>
                    <td className={td}>
                      <Link href={`/admin/benefit-achiever?tab=5&member=${r.id}#history`} className="text-xs font-medium text-indigo-600 hover:underline">
                        View
                      </Link>
                    </td>
                  </tr>
                );
              })}
          </Table>

          <div id="history" className="mt-10 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-navy-900">
              Payment history{memberFilter && userById.get(memberFilter) ? `: ${userById.get(memberFilter)!.name}` : ""}
            </h3>
            {memberFilter && (
              <Link href="/admin/benefit-achiever?tab=5#history" className="text-xs font-medium text-indigo-600 hover:underline">
                Show all members
              </Link>
            )}
          </div>
          {(() => {
            const history = payouts.filter((p) => p.kind === PAYOUT_KIND.GOLDEN && (!memberFilter || p.userId === memberFilter));
            return (
              <Table head={["Date", "Member", "Amount", "Transaction ID", "Note"]} empty={false}>
                {history.map((p) => {
                  const u = userById.get(p.userId);
                  return (
                    <tr key={p.id} className="border-t border-navy-100">
                      <td className={td}>{p.paidAt.toLocaleDateString("en-IN")}</td>
                      {u ? <MemberCell {...u} /> : <td className={td}>—</td>}
                      <td className={`${td} font-semibold tabular-nums`}>{inr(Number(p.amountInr))}</td>
                      <td className={`${td} font-mono text-xs`}>{p.transactionRef ?? "—"}</td>
                      <td className={`${td} text-navy-600`}>{p.note ?? "—"}</td>
                    </tr>
                  );
                })}
                {history.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-navy-500">No Golden Points payments recorded yet.</td>
                  </tr>
                )}
              </Table>
            );
          })()}
        </section>
      )}

      {/* Page 6: 50-day prizes */}
      {tab === 6 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-navy-900">Page 6: {JOURNEY_DAYS}-day journey prizes</h2>
          <p className="mt-1 text-sm text-navy-600">
            Silver and Bonus Points earned by the end of each member&apos;s {JOURNEY_DAYS}th day after registration. Only members whose{" "}
            {JOURNEY_DAYS} days are over and who reached at least {JOURNEY_PRIZES.at(-1)!.silver.toLocaleString("en-IN")} Silver and{" "}
            {JOURNEY_PRIZES.at(-1)!.bonus.toLocaleString("en-IN")} Bonus Points are listed.
          </p>
          <CountingRule locked>
            Only points earned in the first {JOURNEY_DAYS} days. Each result is recorded when the {JOURNEY_DAYS} days end and never
            changes after that. Points earned later still count on Pages 1–5 and the member&apos;s home page.
          </CountingRule>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            {JOURNEY_PRIZES.map((p) => (
              <span key={p.stage} className="rounded-full bg-amber-50 px-3 py-1 text-amber-800">
                {p.silver.toLocaleString("en-IN")} Silver + {p.bonus.toLocaleString("en-IN")} Bonus → <strong>{p.prize}</strong> ({inr(p.valueInr)})
              </span>
            ))}
          </div>
          <Table head={["Member", "Registered", "Day 50 ended", "Silver at day 50", "Bonus at day 50", "Prize", "Status"]} empty={journeyWinners.length === 0}>
            {journeyWinners
              .sort((a, b) => a.prize!.stage - b.prize!.stage || b.silver - a.silver)
              .map((r) => {
                const u = userById.get(r.userId);
                if (!u) return null;
                const given = payoutsOf(r.userId, PAYOUT_KIND.JOURNEY)[0];
                return (
                  <tr key={r.userId} className="border-t border-navy-100">
                    <MemberCell {...u} />
                    <td className={td}>{r.registeredAt.toLocaleDateString("en-IN")}</td>
                    <td className={td}>
                      {r.endsAt.toLocaleDateString("en-IN")}
                      {r.recordedAt && (
                        <span className="mt-0.5 flex items-center gap-1 text-[11px] text-navy-500">
                          <Lock size={10} /> Recorded {r.recordedAt.toLocaleDateString("en-IN")}
                        </span>
                      )}
                    </td>
                    <td className={`${td} tabular-nums`}>{r.silver.toLocaleString("en-IN")}</td>
                    <td className={`${td} tabular-nums`}>{r.bonus.toLocaleString("en-IN")}</td>
                    <td className={td}>
                      <span className="font-semibold text-navy-900">{r.prize!.prize}</span>
                      <p className="text-xs text-navy-500">{inr(r.prize!.valueInr)}</p>
                    </td>
                    <td className={td}>{given ? <Given date={given.paidAt} /> : <BenefitPayoutButton mode="journey" userId={r.userId} label="Record prize given" />}</td>
                  </tr>
                );
              })}
          </Table>
        </section>
      )}

      <p className="mt-8 text-xs text-navy-500">
        Points counted are approved Silver, Bonus and Golden Points. Gifts, payments and prizes are handed over outside this app; recording
        them here notifies the member and adds them to the history.
      </p>
    </div>
  );
}
