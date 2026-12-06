import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Users } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { getFriendLists } from "@/lib/friend-lists";
import { FriendsSubNav } from "@/components/chat/friends-sub-nav";
import { CreateFriendListForm, DeleteFriendListButton } from "@/components/chat/friend-list-manager";

export default async function FriendListsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/friends/lists");
  if (session.user.role !== "MEMBER") redirect("/dashboard");

  const lists = await getFriendLists(session.user.id);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Friends</h1>
      <p className="mt-1 text-sm text-navy-600">Organize your friends into your own named lists.</p>

      <div className="mt-6">
        <FriendsSubNav />
      </div>

      <div className="mt-6 max-w-md">
        <CreateFriendListForm />
      </div>

      {lists.length === 0 ? (
        <p className="mt-6 text-sm text-navy-500">You haven&apos;t created any lists yet.</p>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lists.map((list) => (
            <div key={list.id} className="flex items-center justify-between rounded-xl border border-navy-100 bg-white p-4 shadow-sm">
              <Link href={`/dashboard/friends/lists/${list.id}`} className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <Users size={16} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-navy-900">{list.name}</p>
                  <p className="text-xs text-navy-500">
                    {list.memberCount} member{list.memberCount === 1 ? "" : "s"}
                  </p>
                </div>
              </Link>
              <DeleteFriendListButton listId={list.id} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
