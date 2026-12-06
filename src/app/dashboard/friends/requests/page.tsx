import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { FriendsSubNav } from "@/components/chat/friends-sub-nav";
import { FriendsGallery } from "@/components/chat/friends-gallery";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";

export default async function FriendRequestsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/friends/requests");
  if (session.user.role !== "MEMBER") redirect("/dashboard");

  const [contacts, placement] = await Promise.all([
    getChatContacts(session.user.id),
    prisma.treePlacement.findUnique({ where: { userId: session.user.id } }),
  ]);
  const requests = contacts.filter((c) => c.friendStatus === "pending_incoming" || c.friendStatus === "pending_outgoing");

  return (
    <MemberPageShell
      name={session.user.name}
      memberId={session.user.memberId}
      isMember
      level={placement?.level ?? null}
      teamContacts={contacts}
    >
      <h1 className="text-2xl font-semibold text-navy-900">Friends</h1>
      <p className="mt-1 text-sm text-navy-600">Requests waiting on your response, and requests you&apos;ve sent.</p>

      <div className="mt-6">
        <FriendsSubNav />
      </div>

      <div className="mt-6">
        <FriendsGallery contacts={requests} emptyMessage="No pending friend requests." autoRefreshMode="requests" />
      </div>
    </MemberPageShell>
  );
}
