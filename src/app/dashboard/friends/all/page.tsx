import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getChatContacts } from "@/lib/chat";
import { FriendsSubNav } from "@/components/chat/friends-sub-nav";
import { FriendsGallery } from "@/components/chat/friends-gallery";

export default async function AllFriendsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/friends/all");
  if (session.user.role !== "MEMBER") redirect("/dashboard");

  const contacts = await getChatContacts(session.user.id);
  const friends = contacts.filter((c) => c.friendStatus === "friends");

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Friends</h1>
      <p className="mt-1 text-sm text-navy-600">Everyone you&apos;re already friends with.</p>

      <div className="mt-6">
        <FriendsSubNav />
      </div>

      <div className="mt-6">
        <FriendsGallery contacts={friends} emptyMessage="You don't have any friends yet." />
      </div>
    </div>
  );
}
