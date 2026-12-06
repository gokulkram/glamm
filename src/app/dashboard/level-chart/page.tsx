import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getApplicationLevelChart } from "@/lib/level-chart";
import { getChatContacts } from "@/lib/chat";
import { getMemberSummary } from "@/lib/member-summary";
import { LevelChartTable } from "@/components/level-chart/level-chart-table";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { MemberSummaryCard } from "@/components/dashboard/member-summary-card";
import type { LegSlot } from "@/components/tree/leg-form-card";
import { isAwaitingMatching } from "@/lib/tree/matching";
import { AwaitingMatchingNotice } from "@/components/level-chart/awaiting-matching-notice";

export default async function LevelChartPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/level-chart");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const awaitingMatching = isMember && (await isAwaitingMatching(user.id));

  const [rows, placementWithChildren, teamContacts, selfSummary] = await Promise.all([
    awaitingMatching ? Promise.resolve([]) : getApplicationLevelChart(user.id),
    isMember
      ? prisma.treePlacement.findUnique({
          where: { userId: user.id },
          include: {
            children: {
              include: { user: { include: { profile: { select: { showPhotoInLevelChart: true } } } } },
              orderBy: { position: "asc" },
            },
          },
        })
      : null,
    isMember ? getChatContacts(user.id) : [],
    isMember ? getMemberSummary(user.id, true) : null,
  ]);

  const legSlots: LegSlot[] = [1, 2, 3].map((position) => {
    const child = placementWithChildren?.children.find((c) => c.position === position);
    return child
      ? {
          position,
          filled: true,
          memberId: child.user.memberId,
          name: child.user.name,
          // Respects the leg member's "Show my photo" Level Chart setting.
          photoUrl: child.user.profile?.showPhotoInLevelChart === false ? null : child.user.photoUrl,
          status: child.user.status,
        }
      : { position, filled: false };
  });
  const referralLink = `${process.env.NEXTAUTH_URL ?? ""}/register/referral?ref=${user.memberId}`;

  return (
    <MemberPageShell
      name={user.name}
      memberId={user.memberId}
      isMember={isMember}
      level={placementWithChildren?.level ?? null}
      teamContacts={teamContacts}
    >
      <div className={isMember && selfSummary ? "grid gap-6 lg:grid-cols-[300px_1fr]" : ""}>
        {isMember && selfSummary && (
          <div>
            <MemberSummaryCard
              title="You"
              stats={selfSummary.stats}
              legSlots={legSlots}
              registerHrefBase={referralLink}
              legColumns={1}
              viewerUserId={user.id}
            />
          </div>
        )}

        <div>
          <h2 className="text-lg font-semibold text-navy-900">Level Chart</h2>
          <p className="mt-1 text-sm text-navy-600">
            Your 9-level introducer chain — level 9 is you, level 8 is who introduced you, and so
            on up the chain. Blank rows mean the chain ends there (e.g. a Direct Entry join has no
            introducer above it).
          </p>

          <div className="mt-6">{awaitingMatching ? <AwaitingMatchingNotice /> : <LevelChartTable rows={rows} />}</div>
        </div>
      </div>
    </MemberPageShell>
  );
}
