import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getNodeWithChildren } from "@/lib/tree/view";
import { TreeExplorer } from "@/components/tree/tree-explorer";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";
import { getChatContacts } from "@/lib/chat";

export default async function MyTreePage({
  searchParams,
}: {
  searchParams: Promise<{ focus?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/tree");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin/tree");

  const { focus } = await searchParams;
  const isMember = session.user.role === "MEMBER";
  const [placement, teamContacts] = await Promise.all([
    prisma.treePlacement.findUnique({ where: { userId: session.user.id } }),
    isMember ? getChatContacts(session.user.id) : [],
  ]);

  return (
    <MemberPageShell
      name={session.user.name}
      memberId={session.user.memberId}
      isMember={isMember}
      level={placement?.level ?? null}
      teamContacts={teamContacts}
    >
      <h1 className="text-2xl font-semibold text-navy-900">My tree view</h1>
      <p className="mt-1 text-sm text-navy-600">
        Up to 10 levels of your own downline. Referral attribution and tree placement are kept
        separate — placement here reflects where someone was slotted, which can differ from who
        referred them if their sponsor&apos;s direct slots were already full.
      </p>

      {!placement ? (
        <p className="mt-6 text-navy-600">
          Only registered members have a tree placement. Customer accounts don&apos;t appear here.
        </p>
      ) : (
        <TreeViewSection placementId={placement.id} viewerUserId={session.user.id} focus={focus} />
      )}
    </MemberPageShell>
  );
}

async function TreeViewSection({
  placementId,
  viewerUserId,
  focus,
}: {
  placementId: string;
  viewerUserId: string;
  focus?: string;
}) {
  const result = await getNodeWithChildren(placementId, viewerUserId);
  if (!result) return <p className="mt-6 text-navy-600">Tree data not found.</p>;

  return (
    <div className="mt-6 rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
      <TreeExplorer
        root={result.node}
        initialChildren={result.children}
        viewerUserId={viewerUserId}
        initialFocusMemberId={focus}
      />
    </div>
  );
}
