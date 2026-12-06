import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PointEntryActions } from "@/components/admin/point-entry-actions";

export default async function AdminPointsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/points");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [silverEntries, goldenEntries] = await Promise.all([
    prisma.silverPointLedger.findMany({
      include: { user: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.goldenPointLedger.findMany({
      include: { user: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy-900">Points ledgers</h1>
        <div className="flex items-center gap-4">
          <Link href="/admin/points/summary" className="text-sm font-medium text-navy-700 underline">
            Member-wise summary
          </Link>
          <Link href="/admin/reward-rules" className="text-sm font-medium text-navy-700 underline">
            Reward rules
          </Link>
        </div>
      </div>
      <p className="mt-1 text-sm text-navy-600">
        Currently empty on a fresh install — nothing in this application credits points
        automatically. Entries only appear if a legally-approved, enabled rule produces them in
        the future, or an admin creates one directly for a documented reason.
      </p>

      <LedgerTable title="Silver Points" entries={silverEntries} ledgerType="silver" />
      <LedgerTable title="Golden Points" entries={goldenEntries} ledgerType="golden" />
    </div>
  );
}

function LedgerTable({
  title,
  entries,
  ledgerType,
}: {
  title: string;
  ledgerType: "silver" | "golden";
  entries: Array<{
    id: string;
    points: number;
    reason: string;
    status: string;
    createdAt: Date;
    user: { memberId: string; name: string };
  }>;
}) {
  return (
    <div className="mt-8">
      <h2 className="text-lg font-semibold text-navy-900">{title}</h2>
      <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-2 font-medium">Member</th>
              <th className="px-4 py-2 font-medium">Points</th>
              <th className="px-4 py-2 font-medium">Reason</th>
              <th className="px-4 py-2 font-medium">Date</th>
              <th className="px-4 py-2 font-medium">Status / Actions</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id} className="border-t border-navy-100">
                <td className="px-4 py-2 text-navy-900">{entry.user.memberId}</td>
                <td className="px-4 py-2 text-navy-700">{entry.points}</td>
                <td className="px-4 py-2 text-navy-700">{entry.reason}</td>
                <td className="px-4 py-2 text-navy-700">
                  {entry.createdAt.toLocaleDateString("en-IN")}
                </td>
                <td className="px-4 py-2">
                  <PointEntryActions ledgerType={ledgerType} entryId={entry.id} status={entry.status} />
                </td>
              </tr>
            ))}
            {entries.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-navy-500">
                  No entries yet.
                </td>
              </tr>
            )}
          </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
