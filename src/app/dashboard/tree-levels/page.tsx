import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLevelCapacityReport } from "@/lib/tree/view";
import { getChatContacts } from "@/lib/chat";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";

export default async function TreeLevelsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/tree-levels");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin/tree");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [rows, treePlacement, teamContacts] = await Promise.all([
    getLevelCapacityReport(user.id),
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
  ]);

  return (
    <MemberPageShell
      name={user.name}
      memberId={user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <h2 className="text-lg font-semibold text-navy-900">Tree Levels</h2>
      <p className="mt-1 text-sm text-navy-600">
        How many of your downline&apos;s slots are filled, level by level — each level holds 3× as
        many slots as the one above it, up to 10 levels.
      </p>

      {!rows ? (
        <p className="mt-6 text-navy-600">
          Only registered members have a tree placement.{" "}
          <Link href="/dashboard/tree" className="underline">
            View tree
          </Link>
        </p>
      ) : (
        <div className="mt-6 max-w-2xl overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-premium">
          <div className="h-1.5 w-full bg-gradient-to-r from-navy-800 to-indigo-600" />
          <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-5 py-3 font-medium">Level</th>
                <th className="px-5 py-3 font-medium">Available Entries</th>
                <th className="px-5 py-3 font-medium">Filled Entries</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const pct = row.available > 0 ? Math.min(100, Math.round((row.filled / row.available) * 100)) : 0;
                return (
                  <tr key={row.level} className="border-t border-navy-100">
                    <td className="px-5 py-3 font-medium text-navy-900">
                      {row.level}
                      {row.level === 1 && <span className="ml-2 text-xs font-normal text-navy-400">(you)</span>}
                    </td>
                    <td className="px-5 py-3 text-navy-700">{row.available.toLocaleString()}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="w-16 shrink-0 text-navy-700">{row.filled.toLocaleString()}</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-navy-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-navy-800 to-indigo-600"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-10 shrink-0 text-right text-xs text-navy-400">{pct}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </MemberPageShell>
  );
}
