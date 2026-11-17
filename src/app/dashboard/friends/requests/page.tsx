import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getChatContacts } from "@/lib/chat";
import { FriendsSubNav } from "@/components/chat/friends-sub-nav";
import { FriendsGallery } from "@/components/chat/friends-gallery";

export default async function FriendRequestsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/friends/requests");
  if (session.user.role !== "MEMBER") redirect("/dashboard");

  const contacts = await getChatContacts(session.user.id);
  const requests = contacts.filter((c) => c.friendStatus === "pending_incoming" || c.friendStatus === "pending_outgoing");

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Friends</h1>
      <p className="mt-1 text-sm text-navy-600">Requests waiting on your response, and requests you&apos;ve sent.</p>

      <div className="mt-6">
        <FriendsSubNav />
      </div>

      <div className="mt-6">
        <FriendsGallery contacts={requests} emptyMessage="No pending friend requests." autoRefreshMode="requests" />
      </div>
    </div>
  );
}
