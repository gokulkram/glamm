import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Medal, Crown, Sparkles, Layers, CheckCircle2, CircleDashed, ArrowRight } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { POINT_TYPES, POINT_TERMS, type PointType } from "@/lib/point-terms";
import { getBonusPointsByAccount } from "@/lib/points/total-bonus";

const TYPE_STYLE: Record<PointType, { icon: typeof Medal; badge: string; head: string }> = {
  SILVER: { icon: Medal, badge: "bg-slate-100 text-slate-700", head: "bg-slate-50" },
  GOLDEN: { icon: Crown, badge: "bg-amber-100 text-amber-700", head: "bg-amber-50" },
  BONUS: { icon: Sparkles, badge: "bg-indigo-100 text-indigo-700", head: "bg-indigo-50" },
  TOTAL_BONUS: { icon: Layers, badge: "bg-violet-100 text-violet-700", head: "bg-violet-50" },
};

const HOW_POINTS_ARE_ADDED = [
  { step: "Do a qualifying activity", detail: "For example a registration in your direct slots, a confirmed payment, or completing your bank details." },
  { step: "Points are credited automatically", detail: "The system adds the points to your account straight away. You don't need to apply or claim them." },
  { step: "Check your balance", detail: "Every credit appears in My Points with its type, reason and date." },
  { step: "Manual credits", detail: "UPI scan-to-pay bonus points are added when the admin verifies your payment." },
];

const GENERAL_TERMS = [
  "Points are recognition points, not cash. Your point balance is not automatically converted into money or paid out.",
  "A way of earning only applies while it is marked Active in the tables above. The company switches each one on or off and may change the points it gives.",
  "Points earned while a rule was active stay in your account if the rule is later switched off.",
  "The company may reverse points credited by mistake or through misuse. Reversed points no longer count toward your balance.",
  "Points are credited to the account the activity belongs to and cannot be moved to another member.",
];

export default async function PointTermsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/point-terms");

  const isMember = session.user.role === "MEMBER";
  const [placement, teamContacts, rules, silver, golden, bonusByAccount] = await Promise.all([
    prisma.treePlacement.findUnique({ where: { userId: session.user.id } }),
    isMember ? getChatContacts(session.user.id) : [],
    prisma.rewardRule.findMany({ select: { code: true, isEnabled: true, config: true } }),
    prisma.silverPointLedger.aggregate({ where: { userId: session.user.id, status: "APPROVED" }, _sum: { points: true } }),
    prisma.goldenPointLedger.aggregate({ where: { userId: session.user.id, status: "APPROVED" }, _sum: { points: true } }),
    getBonusPointsByAccount(session.user.id),
  ]);
  const ruleByCode = new Map(rules.map((r) => [r.code, r]));
  const totalBonus = bonusByAccount.reduce((sum, a) => sum + a.points, 0);
  const balances: Record<PointType, number> = {
    SILVER: silver._sum.points ?? 0,
    GOLDEN: golden._sum.points ?? 0,
    BONUS: bonusByAccount[0]?.points ?? 0, // main account
    TOTAL_BONUS: totalBonus,
  };

  const terms = POINT_TERMS.map((t) => {
    const rule = t.ruleCode ? ruleByCode.get(t.ruleCode) : null;
    const config = (rule?.config ?? null) as Record<string, unknown> | null;
    return { ...t, active: t.ruleCode === null ? true : Boolean(rule?.isEnabled), pointsText: t.points(config), conditionsText: t.conditions(config) };
  });

  return (
    <MemberPageShell
      name={session.user.name}
      memberId={session.user.memberId}
      isMember={isMember}
      level={placement?.level ?? null}
      teamContacts={teamContacts}
    >
      <h1 className="text-2xl font-semibold text-navy-900">Point Terms</h1>
      <p className="mt-1 text-sm text-navy-600">The types of points, how to earn each one, and how they reach your account.</p>

      {/* 1. Types of points */}
      <section className="mt-6">
        <h2 className="text-lg font-semibold text-navy-900">Types of points</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-navy-100 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-navy-50 text-left text-navy-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Point type</th>
                  <th className="px-4 py-2 font-medium">What it is</th>
                  <th className="px-4 py-2 font-medium">Earned from</th>
                  <th className="px-4 py-2 text-right font-medium">Your balance</th>
                </tr>
              </thead>
              <tbody>
                {POINT_TYPES.map((p) => {
                  const s = TYPE_STYLE[p.type];
                  return (
                    <tr key={p.type} className="border-t border-navy-100 align-top">
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${s.badge}`}>
                          <s.icon size={13} />
                          {p.name}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-navy-700">{p.summary}</td>
                      <td className="px-4 py-3 text-navy-700">{p.earnedFrom}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-navy-900">{balances[p.type]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <Link href="/dashboard/points" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:underline">
          See every credit in My Points <ArrowRight size={14} />
        </Link>

        {/* How Total Bonus Points is calculated, with the member's own figures */}
        <div className="mt-6 rounded-xl border border-violet-100 bg-violet-50/40 p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
            <Layers size={16} className="text-violet-600" />
            Method for calculating Total Bonus Points
          </h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-navy-700">
            <li>Each registration you hold is an account: your main account, plus one account for every Re-Registration (re-entry).</li>
            <li>Every account earns Bonus Points on its own — a re-entry registration earns from its own legs.</li>
            <li>Total Bonus Points = the Bonus Points of your main account + the Bonus Points of each re-entry registration.</li>
          </ol>
          <div className="mt-4 overflow-hidden rounded-lg border border-violet-100 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-violet-50 text-left text-navy-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Your account</th>
                  <th className="px-4 py-2 text-right font-medium">Bonus Points</th>
                </tr>
              </thead>
              <tbody>
                {bonusByAccount.map((a) => (
                  <tr key={a.key} className="border-t border-violet-100">
                    <td className="px-4 py-2 text-navy-700">{a.label}</td>
                    <td className="px-4 py-2 text-right tabular-nums text-navy-900">{a.points.toLocaleString("en-IN")}</td>
                  </tr>
                ))}
                <tr className="border-t border-violet-200 bg-violet-50/60 font-semibold">
                  <td className="px-4 py-2 text-navy-900">Total Bonus Points</td>
                  <td className="px-4 py-2 text-right tabular-nums text-violet-700">{totalBonus.toLocaleString("en-IN")}</td>
                </tr>
              </tbody>
            </table>
          </div>
          {bonusByAccount.length === 1 && (
            <p className="mt-2 text-xs text-navy-500">
              You have no re-entry registrations yet, so your Total Bonus Points equals your main account&apos;s Bonus Points.
            </p>
          )}
        </div>
      </section>

      {/* 2. How to earn, per type */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-navy-900">How to earn points: detailed terms</h2>
        <p className="mt-1 text-sm text-navy-600">
          <span className="font-medium text-green-700">Active</span> means you earn it today.{" "}
          <span className="font-medium text-navy-500">Not active yet</span> means the company hasn&apos;t switched it on.
        </p>

        {POINT_TYPES.map((p) => {
          const s = TYPE_STYLE[p.type];
          const rows = terms.filter((t) => t.type === p.type);
          // Total Bonus Points isn't earned directly — its method is explained above.
          if (rows.length === 0) return null;
          return (
            <div key={p.type} className="mt-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                <s.icon size={16} />
                {p.name}
              </h3>
              <div className="mt-2 overflow-hidden rounded-xl border border-navy-100 bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className={`text-left text-navy-500 ${s.head}`}>
                      <tr>
                        <th className="w-10 px-4 py-2 font-medium">#</th>
                        <th className="px-4 py-2 font-medium">How to earn</th>
                        <th className="px-4 py-2 font-medium">Points</th>
                        <th className="px-4 py-2 font-medium">Terms &amp; conditions</th>
                        <th className="px-4 py-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((t, i) => (
                        <tr key={i} className="border-t border-navy-100 align-top">
                          <td className="px-4 py-3 text-navy-400">{i + 1}</td>
                          <td className="px-4 py-3 text-navy-900">
                            {t.howToEarn}
                            {t.action && (
                              <Link href={t.action.href} className="mt-1 block text-xs font-medium text-indigo-600 hover:underline">
                                {t.action.label} →
                              </Link>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-semibold text-navy-900">{t.pointsText}</td>
                          <td className="px-4 py-3 text-navy-600">{t.conditionsText}</td>
                          <td className="px-4 py-3">
                            {t.active ? (
                              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">
                                <CheckCircle2 size={12} /> Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-navy-100 px-2.5 py-1 text-xs font-medium text-navy-500">
                                <CircleDashed size={12} /> Not active yet
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* 3. How points are added */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-navy-900">How points are added to my account</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-navy-100 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-navy-50 text-left text-navy-500">
                <tr>
                  <th className="w-16 px-4 py-2 font-medium">Step</th>
                  <th className="px-4 py-2 font-medium">What happens</th>
                  <th className="px-4 py-2 font-medium">Details</th>
                </tr>
              </thead>
              <tbody>
                {HOW_POINTS_ARE_ADDED.map((s, i) => (
                  <tr key={s.step} className="border-t border-navy-100 align-top">
                    <td className="px-4 py-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">{i + 1}</span>
                    </td>
                    <td className="px-4 py-3 font-medium text-navy-900">{s.step}</td>
                    <td className="px-4 py-3 text-navy-600">{s.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 4. General terms */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-navy-900">General terms</h2>
        <ol className="mt-3 list-decimal space-y-1.5 rounded-xl border border-navy-100 bg-white p-5 pl-9 text-sm text-navy-700">
          {GENERAL_TERMS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-navy-500">
          See also the full{" "}
          <Link href="/terms" className="underline">
            Terms &amp; Conditions
          </Link>
          .
        </p>
      </section>
    </MemberPageShell>
  );
}
