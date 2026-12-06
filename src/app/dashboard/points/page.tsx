import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { getTotalBonusPoints, getBonusPointsByAccount } from "@/lib/points/total-bonus";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BackToDashboardLink } from "@/components/dashboard/back-to-dashboard-link";

export default async function MyPointsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/points");

  const isMember = session.user.role === "MEMBER";

  const [silverEntries, goldenEntries, bonusEntries, treePlacement, teamContacts] = await Promise.all([
    prisma.silverPointLedger.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.goldenPointLedger.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.bonusPointLedger.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
    }),
    isMember ? prisma.treePlacement.findUnique({ where: { userId: session.user.id } }) : null,
    isMember ? getChatContacts(session.user.id) : [],
  ]);

  const silverBalance = silverEntries
    .filter((e) => e.status === "APPROVED")
    .reduce((sum, e) => sum + e.points, 0);
  const goldenBalance = goldenEntries
    .filter((e) => e.status === "APPROVED")
    .reduce((sum, e) => sum + e.points, 0);
  // Bonus Points = main account; Total = main account + every re-entry position
  // (the rule lives in lib/points/total-bonus).
  const bonusBalance = bonusEntries
    .filter((e) => e.status === "APPROVED" && !e.reEntryPlacementId)
    .reduce((sum, e) => sum + e.points, 0);
  const [accumulatedBonusBalance, bonusByAccount] = await Promise.all([
    getTotalBonusPoints(session.user.id),
    getBonusPointsByAccount(session.user.id),
  ]);

  return (
    <MemberPageShell
      name={session.user.name}
      memberId={session.user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <BackToDashboardLink />
      <h1 className="text-2xl font-semibold text-navy-900">My points</h1>
      <p className="mt-1 text-sm text-navy-600">
        Silver, Bonus, and Golden Points are not cash, not withdrawable funds, and not a promise
        of income. Any reward tied to them is disabled pending legal review of the compensation
        plan — see{" "}
        <a href="/terms" className="underline">Terms &amp; Conditions</a>.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-navy-500">Silver Points</p>
          <p className="mt-2 text-2xl font-semibold text-navy-900">{silverBalance}</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-amber-600">Bonus Points</p>
          <p className="mt-2 text-2xl font-semibold text-navy-900">{bonusBalance}</p>
          {bonusByAccount.length > 1 && <p className="mt-1 text-xs text-navy-500">Main account</p>}
        </div>
        <div
          className="rounded-xl border border-amber-200 bg-amber-50/60 p-5 shadow-sm"
          title="Bonus Points summed across your account and every re-entry registration you hold."
        >
          <p className="text-xs font-medium uppercase tracking-wide text-amber-600">Accumulated Bonus Points</p>
          <p className="mt-2 text-2xl font-semibold text-navy-900">{accumulatedBonusBalance}</p>
        </div>
        <div className="rounded-xl border border-gold-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-gold-600">Golden Points</p>
          <p className="mt-2 text-2xl font-semibold text-navy-900">{goldenBalance}</p>
        </div>
      </div>

      {bonusByAccount.length > 1 && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-navy-900">Total Bonus Points by account</h2>
          <p className="mt-1 text-sm text-navy-600">
            Each re-entry registration is an account of its own and earns Bonus Points from its own legs. Your Total
            Bonus Points is the sum of all of them.
          </p>
          <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
            <table className="w-full text-sm">
              <tbody>
                {bonusByAccount.map((a) => (
                  <tr key={a.key} className="border-t border-navy-100 first:border-t-0">
                    <td className="px-4 py-2 text-navy-700">{a.label}</td>
                    <td className="px-4 py-2 text-right tabular-nums text-navy-900">{a.points.toLocaleString("en-IN")}</td>
                  </tr>
                ))}
                <tr className="border-t border-navy-200 bg-amber-50/60 font-semibold">
                  <td className="px-4 py-2 text-navy-900">Total Bonus Points</td>
                  <td className="px-4 py-2 text-right tabular-nums text-navy-900">
                    {accumulatedBonusBalance.toLocaleString("en-IN")}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      <PointHistory title="Silver Points history" entries={silverEntries} />
      <PointHistory title="Bonus Points history" entries={bonusEntries} />
      <PointHistory title="Golden Points history" entries={goldenEntries} />
    </MemberPageShell>
  );
}

function PointHistory({
  title,
  entries,
}: {
  title: string;
  entries: Array<{ id: string; points: number; reason: string; status: string; createdAt: Date; reEntryPlacementId?: string | null }>;
}) {
  return (
    <div className="mt-8">
      <h2 className="text-lg font-semibold text-navy-900">{title}</h2>
      {entries.length === 0 ? (
        <p className="mt-2 text-sm text-navy-600">No entries yet.</p>
      ) : (
        <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Points</th>
                <th className="px-4 py-2 font-medium">Reason</th>
                <th className="px-4 py-2 font-medium">Date</th>
                <th className="px-4 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id} className="border-t border-navy-100">
                  <td className="px-4 py-2 text-navy-900">{entry.points}</td>
                  <td className="px-4 py-2 text-navy-700">
                    {entry.reason}
                    {entry.reEntryPlacementId && (
                      <span className="ml-2 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                        Re-entry
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-navy-700">
                    {entry.createdAt.toLocaleDateString("en-IN")}
                  </td>
                  <td className="px-4 py-2 text-navy-700">{entry.status}</td>
                </tr>
              ))}
            </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
