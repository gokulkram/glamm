import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Crown } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { getMyBonusPointsTotal, getDirectorLevelList, DIRECTOR_THRESHOLD_POINTS } from "@/lib/directors";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";

export default async function DirectorsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/directors");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [treePlacement, teamContacts, myBonusPoints, directorList] = await Promise.all([
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
    isMember ? getMyBonusPointsTotal(user.id) : 0,
    isMember ? getDirectorLevelList() : [],
  ]);

  const qualifies = myBonusPoints >= DIRECTOR_THRESHOLD_POINTS;
  const progressPercent = Math.min(100, Math.round((myBonusPoints / DIRECTOR_THRESHOLD_POINTS) * 100));

  return (
    <MemberPageShell
      name={user.name}
      memberId={user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-900 via-purple-800 to-gold-600 px-6 py-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <Crown size={28} />
          </span>
          <div>
            <h1 className="text-lg font-bold tracking-wide sm:text-xl">👑 Director-Level List</h1>
            <p className="mt-1 text-sm text-white/85">
              Reach {DIRECTOR_THRESHOLD_POINTS.toLocaleString("en-IN")} accumulated Bonus Points to qualify.
            </p>
          </div>
        </div>
      </div>

      <p className="mt-4 text-xs text-navy-500">
        Every six months, the company may allocate a share of its profits among everyone on the
        Director-Level List, based on Bonus Points earned in that period. This page tracks
        qualification only — it does not calculate or promise any profit-share amount. Any actual
        distribution is a separate, manually-administered process, is not automatic, and is not
        guaranteed. Bonus Points are not cash. See{" "}
        <a href="/terms" className="underline">Terms &amp; Conditions</a>.
      </p>

      {!isMember ? (
        <p className="mt-6 text-sm text-navy-600">Only registered members can appear on the Director-Level List.</p>
      ) : (
        <>
          <div className="mt-6 rounded-2xl border border-navy-100 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-navy-600">Your Bonus Points</p>
              {qualifies ? (
                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                  On the Director-Level List
                </span>
              ) : (
                <span className="rounded-full bg-navy-50 px-3 py-1 text-xs font-medium text-navy-500">
                  Not yet qualified
                </span>
              )}
            </div>
            <p className="mt-1 text-3xl font-bold text-navy-900">{myBonusPoints.toLocaleString("en-IN")}</p>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-navy-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-gold-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-navy-500">
              {progressPercent}% of {DIRECTOR_THRESHOLD_POINTS.toLocaleString("en-IN")} points
            </p>
          </div>

          <div className="mt-8">
            <h2 className="text-lg font-semibold text-navy-900">Current Director-Level List</h2>
            {directorList.length === 0 ? (
              <p className="mt-2 text-sm text-navy-500">No members have reached the threshold yet.</p>
            ) : (
              <div className="mt-3 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-premium">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                  <thead className="bg-navy-50 text-left text-navy-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">Rank</th>
                      <th className="px-4 py-3 font-medium">Member</th>
                      <th className="px-4 py-3 font-medium">Bonus Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {directorList.map((d, index) => {
                      const isYou = d.userId === user.id;
                      return (
                        <tr key={d.userId} className={`border-t border-navy-100 ${isYou ? "bg-gold-50/50" : ""}`}>
                          <td className="px-4 py-3 font-semibold text-navy-900">#{index + 1}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={d.photoUrl ?? DEFAULT_AVATAR} alt="" className="h-8 w-8 rounded-full object-cover" />
                              <div>
                                <p className="font-medium text-navy-900">
                                  {d.name} {isYou && <span className="text-xs font-normal text-gold-600">(You)</span>}
                                </p>
                                <p className="font-mono text-xs text-navy-400">{d.memberId}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-semibold text-navy-900">{d.totalBonusPoints.toLocaleString("en-IN")}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </MemberPageShell>
  );
}
