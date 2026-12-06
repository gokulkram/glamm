import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getMyTeamList } from "@/lib/tree/view";
import { getChatContacts } from "@/lib/chat";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-700",
  PENDING: "bg-gold-100 text-gold-700",
  SUSPENDED: "bg-red-100 text-red-700",
  INACTIVE: "bg-navy-100 text-navy-600",
};

export default async function MyTeamPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/my-team");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [team, treePlacement, teamContacts] = await Promise.all([
    isMember ? getMyTeamList(user.id) : null,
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
      <h2 className="text-lg font-semibold text-navy-900">My Team</h2>
      <p className="mt-1 text-sm text-navy-600">
        Everyone in your downline, across all levels, as a flat list — see{" "}
        <Link href="/dashboard/tree" className="underline">
          Tree View
        </Link>{" "}
        for the diagram.
      </p>

      {!team ? (
        <p className="mt-6 text-navy-600">Only registered members have a tree placement.</p>
      ) : team.length === 0 ? (
        <p className="mt-6 text-navy-600">No one is in your team yet.</p>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-premium">
          <div className="h-1.5 w-full bg-gradient-to-r from-navy-800 to-indigo-600" />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-5 py-3 font-medium">Member</th>
                <th className="px-5 py-3 font-medium">Level</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Their direct team</th>
                <th className="px-5 py-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody>
              {team.map((m) => (
                <tr key={m.placementId} className="border-t border-navy-100">
                  <td className="px-5 py-3 text-navy-900">
                    {m.displayName} <span className="font-mono text-xs text-navy-400">{m.memberId}</span>
                  </td>
                  <td className="px-5 py-3 text-navy-700">{m.level}</td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${STATUS_STYLES[m.status] ?? "bg-navy-100 text-navy-600"}`}>
                      {m.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-navy-700">{m.directReferrals}/3</td>
                  <td className="px-5 py-3 text-navy-700">{m.joinedAt.toLocaleDateString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
            </table>
          </div>
        </div>
      )}
    </MemberPageShell>
  );
}
