import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Trophy } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { getMyCricketTeam, isEligibleForCricketRegistration } from "@/lib/cricket";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { CricketTeamForm } from "@/components/cricket/cricket-team-form";

export default async function CricketPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/cricket");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [treePlacement, teamContacts, myTeam, eligible] = await Promise.all([
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
    isMember ? getMyCricketTeam(user.id) : null,
    isMember ? isEligibleForCricketRegistration(user.id) : false,
  ]);

  return (
    <MemberPageShell
      name={user.name}
      memberId={user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-green-700 to-emerald-600 px-6 py-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <Trophy size={28} />
          </span>
          <div>
            <h1 className="text-lg font-bold tracking-wide sm:text-xl">🏏 Cricket Tournament</h1>
            <p className="mt-1 text-sm text-white/85">
              1st Prize: <span className="font-semibold">₹2,00,000</span> + Trophy. Register your
              15-member team to take part.
            </p>
          </div>
        </div>
      </div>

      <p className="mt-4 text-xs text-navy-500">
        Entry is free team registration — not a cash reward tied to referrals or tree position.
        Tournament rules, schedule, and venue will be shared with registered teams separately.
      </p>

      {!isMember ? (
        <p className="mt-6 text-sm text-navy-600">Only registered members can enter a team.</p>
      ) : !eligible && !myTeam ? (
        <p className="mt-6 text-sm text-navy-600">
          Cricket team registration is open only to members who joined via Referral Entry.
        </p>
      ) : myTeam ? (
        <div className="mt-6">
          <div className="rounded-2xl border border-navy-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-navy-500">Your team</p>
            <p className="text-xl font-semibold text-navy-900">{myTeam.teamName}</p>
            <p className="mt-2 text-xs font-medium uppercase tracking-wide text-navy-500">Team code</p>
            <p className="font-mono text-2xl font-bold text-green-700">{myTeam.teamCode}</p>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-navy-50 text-left text-navy-500">
                <tr>
                  <th className="px-4 py-3 font-medium">#</th>
                  <th className="px-4 py-3 font-medium">Player</th>
                  <th className="px-4 py-3 font-medium">Nickname</th>
                  <th className="px-4 py-3 font-medium">City</th>
                  <th className="px-4 py-3 font-medium">Date of Birth</th>
                  <th className="px-4 py-3 font-medium">Age</th>
                  <th className="px-4 py-3 font-medium">Mobile</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                </tr>
              </thead>
              <tbody>
                {myTeam.members.map((m) => (
                  <tr key={m.id} className="border-t border-navy-100">
                    <td className="px-4 py-3 text-navy-500">{m.position}</td>
                    <td className="px-4 py-3 font-medium text-navy-900">{m.name}</td>
                    <td className="px-4 py-3 text-navy-700">{m.nickname ?? "—"}</td>
                    <td className="px-4 py-3 text-navy-700">{m.city}</td>
                    <td className="px-4 py-3 text-navy-700">{m.dateOfBirth.toLocaleDateString("en-IN")}</td>
                    <td className="px-4 py-3 text-navy-700">{m.age}</td>
                    <td className="px-4 py-3 text-navy-700">{m.mobile}</td>
                    <td className="px-4 py-3 text-navy-700">{m.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="mt-6">
          <h2 className="text-lg font-semibold text-navy-900">Register your team</h2>
          <p className="mt-1 text-sm text-navy-600">Enter all 15 players&apos; basic details below.</p>
          <div className="mt-4">
            <CricketTeamForm />
          </div>
        </div>
      )}
    </MemberPageShell>
  );
}
