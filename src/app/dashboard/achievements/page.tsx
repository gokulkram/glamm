import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Award, Lock } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { getChatContacts } from "@/lib/chat";
import { ACHIEVEMENT_ACCENTS } from "@/lib/achievements";
import { getMemberSummary } from "@/lib/member-summary";
import { prisma } from "@/lib/prisma";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { BackToDashboardLink } from "@/components/dashboard/back-to-dashboard-link";

export default async function AchievementsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/achievements");
  if (session.user.role !== "MEMBER") redirect("/dashboard");

  const [selfSummary, treePlacement, teamContacts] = await Promise.all([
    getMemberSummary(session.user.id, true),
    prisma.treePlacement.findUnique({ where: { userId: session.user.id } }),
    getChatContacts(session.user.id),
  ]);

  const achievements = selfSummary?.achievements ?? [];

  return (
    <MemberPageShell
      name={session.user.name}
      memberId={session.user.memberId}
      isMember
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <BackToDashboardLink />
      <h1 className="text-2xl font-semibold text-navy-900">Achievements</h1>
      <p className="mt-1 text-sm text-navy-600">
        Non-monetary recognition badges only — not a reward, payout, or promise of income.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {achievements.map((a) => {
          const accent = ACHIEVEMENT_ACCENTS[a.accent];
          return (
            <div
              key={a.label}
              className={`flex items-start gap-3 rounded-xl border p-4 transition-shadow hover:shadow-sm ${
                a.unlocked ? `${accent.border} ${accent.bg}` : "border-navy-100 bg-navy-50/40 opacity-60"
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  a.unlocked ? accent.icon : "bg-navy-100 text-navy-400"
                }`}
              >
                {a.unlocked ? <Award size={16} /> : <Lock size={14} />}
              </span>
              <div>
                <p className="text-sm font-semibold text-navy-900">{a.label}</p>
                <p className="text-xs text-navy-500">{a.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </MemberPageShell>
  );
}
